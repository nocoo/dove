import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { Miniflare } from "miniflare";

import cloudflareConfig from "../cloudflare.config";
import {
	assertOwnedRun,
	assertTestMarker,
	stopOwnedProcessGroup,
	validateTestEnvironment,
} from "./l2-isolation";

const ROOT = resolve(import.meta.dirname, "..");

async function availablePort(): Promise<number> {
	const server = createServer();
	await new Promise<void>((accept, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", accept);
	});
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("No local port was allocated");
	await new Promise<void>((accept, reject) =>
		server.close((error) => (error ? reject(error) : accept())),
	);
	return address.port;
}

async function runCommand(
	argv: string[],
	cwd: string,
	env: NodeJS.ProcessEnv,
	signal: AbortSignal,
	timeout: number,
): Promise<void> {
	const [binary, ...args] = argv;
	if (!binary) throw new Error("Missing local command");
	signal.throwIfAborted();
	const child = spawn(binary, args, { cwd, env, stdio: "inherit", detached: true });
	let timer: ReturnType<typeof setTimeout> | undefined;
	let abort: (() => void) | undefined;
	try {
		await new Promise<void>((accept, reject) => {
			child.once("error", reject);
			child.once("exit", (code) =>
				code === 0 ? accept() : reject(new Error(`Local command failed: ${code}`)),
			);
			timer = setTimeout(() => reject(new Error("Local command timed out")), timeout);
			abort = () => reject(new Error("L2 execution interrupted"));
			signal.addEventListener("abort", abort, { once: true });
		});
	} finally {
		clearTimeout(timer);
		if (abort) signal.removeEventListener("abort", abort);
		await stopOwnedProcessGroup(child);
	}
}

async function main(): Promise<void> {
	const values = Object.fromEntries(
		readFileSync(join(ROOT, ".env.test"), "utf8")
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line && !line.startsWith("#"))
			.map((line) => {
				const index = line.indexOf("=");
				return [line.slice(0, index), line.slice(index + 1)];
			}),
	);
	validateTestEnvironment(values, process.env);
	const testConfig =
		typeof cloudflareConfig === "function"
			? await cloudflareConfig({ mode: "test", command: "dev" })
			: cloudflareConfig;
	const dbBinding = testConfig.worker?.env?.DB;
	if (
		!dbBinding ||
		typeof dbBinding !== "object" ||
		!("type" in dbBinding) ||
		dbBinding.type !== "d1" ||
		dbBinding.dev?.remote !== false
	)
		throw new Error("The test environment must explicitly declare one local DB binding");
	const entrypoint =
		typeof testConfig.worker?.entrypoint === "string"
			? testConfig.worker.entrypoint
			: "src/server/index.ts";
	const entry = realpathSync(resolve(ROOT, entrypoint));
	const assets = realpathSync(resolve(ROOT, ".cloudflare/output/v1/workers/default/assets"));
	if (!entry.startsWith(`${ROOT}/`) || !assets.startsWith(`${ROOT}/`))
		throw new Error("Test inputs must remain inside the owned checkout");
	const parent = realpathSync(tmpdir());
	const port = await availablePort();
	const origin = `http://127.0.0.1:${port}`;
	const runId = randomUUID();
	const directory = mkdtempSync(join(parent, "dove-l2-"));
	let server: ChildProcess | undefined;
	let markerVerified = false;
	let owned = false;
	let databaseAttempted = false;
	let failure: unknown;
	const controller = new AbortController();
	const interrupt = () => controller.abort();
	process.once("SIGINT", interrupt);
	process.once("SIGTERM", interrupt);
	try {
		writeFileSync(join(directory, "owner"), runId, { mode: 0o600, flag: "wx" });
		assertOwnedRun(directory, parent, runId);
		owned = true;
		const persist = join(directory, "persist");
		const database = `dove-l2-${runId}`;
		const testValues = {
			D1_WORKER_URL: origin,
			D1_WORKER_API_KEY: "ci-placeholder",
			EMAIL_DRY_RUN: "true",
			RESEND_DRY_RUN: "true",
			DEV_MODE: "true",
			RESEND_API_KEY: "re_ci_placeholder_not_real",
			RESEND_FROM_DOMAIN: "test.example.com",
			DEV_USER: "test@example.test",
			ENVIRONMENT: "test",
		};
		const env = Object.fromEntries(
			Object.entries(process.env).filter(([key]) =>
				["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "SystemRoot"].includes(key),
			),
		);
		Object.assign(env, testValues, {
			PORT: String(port),
			DOVE_TEST_RUN_ID: runId,
			DOVE_L2_DB_NAME: database,
			DOVE_L2_DB_ID: runId,
			CF_PERSIST_TO: persist,
			XDG_CONFIG_HOME: join(directory, "config"),
			CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
		});
		const cfBin = join(ROOT, "node_modules/.bin/cf");
		assertOwnedRun(directory, parent, runId);
		databaseAttempted = true;
		const mf = new Miniflare({
			resourcePersistencePath: join(persist, "v3"),
			workers: [
				{
					config: {
						name: "dove-l2-seed",
						compatibilityDate: "2026-04-01",
						env: {
							DB: { type: "d1", id: runId },
						},
						manifest: {
							mainModule: "index.mjs",
							modules: {
								"index.mjs": {
									type: "esm",
									contents: "export default { fetch() { return new Response('ok'); } };",
								},
							},
						},
					},
				},
			],
		});
		try {
			const db = await mf.getD1Database("DB");
			await db.exec(
				`CREATE TABLE _test_marker (key TEXT PRIMARY KEY, value TEXT NOT NULL); INSERT INTO _test_marker VALUES ('env','test'),('run_id','${runId}');`,
			);
		} finally {
			await mf.dispose();
		}
		server = spawn(
			cfBin,
			[
				"dev",
				"--mode",
				"test",
				"--",
				"--host",
				"127.0.0.1",
				"--port",
				String(port),
				"--strictPort",
			],
			{ cwd: ROOT, env, stdio: "inherit", detached: true },
		);
		let startError: Error | undefined;
		server.on("error", (error) => {
			startError = error;
		});
		const deadline = Date.now() + 60_000;
		while (Date.now() < deadline) {
			controller.signal.throwIfAborted();
			if (startError || server.exitCode !== null || server.signalCode !== null)
				throw startError ?? new Error("Owned cf dev exited before readiness");
			let response: Response;
			try {
				response = await fetch(`${origin}/api/db/init/marker`, {
					signal: AbortSignal.any([controller.signal, AbortSignal.timeout(2_000)]),
				});
			} catch {
				await Bun.sleep(300);
				continue;
			}
			if (!response.ok) throw new Error(`Marker endpoint rejected the run: ${response.status}`);
			assertTestMarker(await response.json(), runId);
			markerVerified = true;
			break;
		}
		if (!markerVerified) throw new Error("Timed out waiting for the owned database marker");
		console.info(`Owned L2 ready at ${origin}; isolated state: ${persist}`);
		const initialized = await fetch(`${origin}/api/db/init`, {
			method: "POST",
			signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]),
		});
		if (!initialized.ok || ((await initialized.json()) as { ok?: boolean }).ok !== true)
			throw new Error("Schema initialization failed");
		await runCommand(
			[
				"bun",
				"test",
				"--path-ignore-patterns=**/node_modules/**",
				"--timeout",
				"15000",
				"e2e/api/",
			],
			ROOT,
			env,
			controller.signal,
			180_000,
		);
		assertTestMarker(
			await (
				await fetch(`${origin}/api/db/init/marker`, {
					signal: AbortSignal.any([controller.signal, AbortSignal.timeout(2_000)]),
				})
			).json(),
			runId,
		);
	} catch (error) {
		failure = error;
	} finally {
		process.removeListener("SIGINT", interrupt);
		process.removeListener("SIGTERM", interrupt);
		let cleanupVerified = !databaseAttempted;
		if (markerVerified && server?.exitCode === null && server.signalCode === null) {
			try {
				const response = await fetch(`${origin}/api/db/init/marker`, {
					signal: AbortSignal.timeout(2_000),
				});
				assertTestMarker(await response.json(), runId);
				cleanupVerified = true;
			} catch {
				console.error("Marker verification failed before cleanup; preserving state");
			}
		}
		if (server) {
			try {
				await stopOwnedProcessGroup(server);
			} catch (error) {
				console.error(`Owned process group cleanup failed; state preserved: ${directory}`);
				failure ??= error;
				cleanupVerified = false;
			}
		}
		if (owned && cleanupVerified) {
			try {
				assertOwnedRun(directory, parent, runId);
				rmSync(directory, { recursive: true });
			} catch (error) {
				failure ??= error;
				console.error(`Owned directory cleanup failed; inspect ${directory}`);
			}
		} else {
			failure ??= new Error("Test state could not be verified for cleanup");
			console.error(`Unverified test state preserved for inspection: ${directory}`);
		}
	}
	if (controller.signal.aborted) failure ??= new Error("L2 execution interrupted");
	if (failure !== undefined) throw failure;
}

await main();
