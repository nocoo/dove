import { afterEach, describe, expect, test, vi } from "bun:test";

import type { Env } from "../env";
import app, { handleLive } from "../index";

function createMockDB(opts: { firstResult?: unknown; throws?: unknown } = {}) {
	const { firstResult = { ok: 1 }, throws } = opts;
	return {
		prepare: vi.fn(() => ({
			bind: vi.fn(() => ({
				first: vi.fn(() => {
					if (throws !== undefined) return Promise.reject(throws);
					if (firstResult instanceof Promise) return firstResult;
					return Promise.resolve(firstResult);
				}),
			})),
			first: vi.fn(() => {
				if (throws !== undefined) return Promise.reject(throws);
				if (firstResult instanceof Promise) return firstResult;
				return Promise.resolve(firstResult);
			}),
		})),
	} as unknown as D1Database;
}

function makeEnv(db?: D1Database): Env {
	return { DB: db } as unknown as Env;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("GET /api/live", () => {
	test("returns 200 + status=ok, checks.db=ok, and contract headers when DB ping succeeds", async () => {
		const env = makeEnv(createMockDB({ firstResult: { ok: 1 } }));
		const res = await app.request(
			"/api/live",
			{ method: "GET", headers: { host: "dove.hexly.ai" } },
			env,
		);
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
		expect(res.headers.get("cache-control")).toBe("no-store");
		expect(res.headers.get("x-content-type-options")).toBe("nosniff");
		expect(res.headers.get("x-robots-tag")).toBe("noindex");
		const body = (await res.json()) as {
			status: string;
			version: string;
			component: string;
			checks: { db: string };
			timestamp: string;
			uptime: number;
			database: { connected: boolean; error?: string };
		};
		expect(body.status).toBe("ok");
		expect(body.component).toBe("dove");
		expect(body.checks).toEqual({ db: "ok" });
		expect(body.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
		expect(typeof body.uptime).toBe("number");
		expect(body.uptime).toBeGreaterThanOrEqual(0);
		expect(body.database.connected).toBe(true);
		expect(body.database.error).toBeUndefined();
	});

	test("returns 503 + status=down when DB binding is missing", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const res = await handleLive(makeEnv(undefined));
		expect(res.status).toBe(503);
		expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
		expect(res.headers.get("cache-control")).toBe("no-store");
		expect(res.headers.get("x-robots-tag")).toBe("noindex");
		const body = (await res.json()) as {
			status: string;
			checks: { db: string };
			database: { connected: boolean };
		};
		expect(body.status).toBe("down");
		expect(body.checks).toEqual({ db: "error" });
		expect(body.database.connected).toBe(false);
		expect(errSpy).toHaveBeenCalledWith("live_check_missing_binding", "DB");
	});

	test("returns 503 + status=down when DB ping returns null or unexpected row", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		for (const firstResult of [null, { ok: 0 }]) {
			const res = await handleLive(makeEnv(createMockDB({ firstResult })));
			expect(res.status).toBe(503);
			const body = (await res.json()) as {
				status: string;
				checks: { db: string };
				database: { connected: boolean };
			};
			expect(body.status).toBe("down");
			expect(body.checks).toEqual({ db: "error" });
			expect(body.database.connected).toBe(false);
		}
		expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "unexpected_result");
	});

	test("returns 503 + status=down without leaking raw error message when DB throws", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const env = makeEnv(createMockDB({ throws: new Error("D1_ERROR: secret internal failure") }));
		const res = await app.request("/api/live", { method: "GET" }, env);
		expect(res.status).toBe(503);
		const text = await res.text();
		expect(text).not.toContain("D1_ERROR: secret internal failure");
		const body = JSON.parse(text) as {
			status: string;
			checks: { db: string };
			database: { connected: boolean; error?: string };
		};
		expect(body.status).toBe("down");
		expect(body.checks).toEqual({ db: "error" });
		expect(body.database).toEqual({ connected: false });
		expect(errSpy).toHaveBeenCalledWith(
			"live_check_db_failed",
			"D1_ERROR: secret internal failure",
		);
	});

	test("handles non-Error throws via console.error without leaking", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const env = makeEnv(createMockDB({ throws: "raw string failure" }));
		const res = await app.request("/api/live", { method: "GET" }, env);
		expect(res.status).toBe(503);
		const text = await res.text();
		expect(text).not.toContain("raw string failure");
		expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "raw string failure");
	});

	test("returns 503 + status=down when DB probe exceeds shared deadline", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const env = makeEnv(createMockDB({ firstResult: new Promise(() => {}) }));
		const res = await handleLive(env, 25);
		expect(res.status).toBe(503);
		const body = (await res.json()) as { status: string; checks: { db: string } };
		expect(body.status).toBe("down");
		expect(body.checks).toEqual({ db: "error" });
		expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "live_timeout");
	});

	test("returns 503 when timeout budget is already exhausted", async () => {
		const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const env = makeEnv(createMockDB({ firstResult: { ok: 1 } }));
		const res = await handleLive(env, 0);
		expect(res.status).toBe(503);
		expect(errSpy).toHaveBeenCalledWith("live_check_db_failed", "live_timeout");
	});
});
