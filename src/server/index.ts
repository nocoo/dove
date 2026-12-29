/**
 * Cloudflare Worker entry point.
 *
 * Hono app serving API routes and static assets (via Workers Static Assets).
 */

import { Hono } from "hono";

import type { Env } from "./env";
import { APP_VERSION } from "./lib/version";
import { authSession } from "./middleware/auth-session";
import { auth } from "./routes/auth";
import { dbInit } from "./routes/db-init";
import { projects } from "./routes/projects";
import { providers } from "./routes/providers";
import { recipients } from "./routes/recipients";
import { sendLogs } from "./routes/send-logs";
import { stats } from "./routes/stats";
import { templates } from "./routes/templates";
import { webhook } from "./routes/webhook";
import { webhookLogs } from "./routes/webhook-logs";

export const LIVE_TIMEOUT_MS = 2_000;

async function withDeadline<T>(promise: Promise<T>, deadline: number): Promise<T> {
	const remaining = deadline - Date.now();
	if (remaining <= 0) throw new Error("live_timeout");
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([
			promise,
			new Promise<never>((_, reject) => {
				timer = setTimeout(() => reject(new Error("live_timeout")), remaining);
			}),
		]);
	} finally {
		if (timer !== undefined) clearTimeout(timer);
	}
}

export async function handleLive(env: Env, timeoutMs = LIVE_TIMEOUT_MS): Promise<Response> {
	const startTime = Date.now();
	const deadline = startTime + timeoutMs;
	let dbConnected = false;

	if (!env.DB) {
		console.error("live_check_missing_binding", "DB");
	} else {
		try {
			const row = await withDeadline(
				env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>(),
				deadline,
			);
			if (row?.ok !== 1) throw new Error("unexpected_result");
			dbConnected = true;
		} catch (err) {
			console.error("live_check_db_failed", err instanceof Error ? err.message : String(err));
		}
	}

	return Response.json(
		{
			status: dbConnected ? "ok" : "down",
			version: APP_VERSION,
			component: "dove",
			checks: { db: dbConnected ? "ok" : "error" },
			timestamp: new Date().toISOString(),
			uptime: (Date.now() - startTime) / 1000,
			database: {
				connected: dbConnected,
			},
		},
		{
			status: dbConnected ? 200 : 503,
			headers: {
				"content-type": "application/json; charset=utf-8",
				"cache-control": "no-store",
				"x-content-type-options": "nosniff",
				"x-robots-tag": "noindex",
			},
		},
	);
}

const app = new Hono<{ Bindings: Env }>();

app.get("/api/live", (c) => handleLive(c.env));

app.use("/*", authSession);

app.route("/api/auth", auth);
app.route("/api/projects", projects);
app.route("/api/recipients", recipients);
app.route("/api/templates", templates);
app.route("/api/providers", providers);
app.route("/api/send-logs", sendLogs);
app.route("/api/webhook-logs", webhookLogs);
app.route("/api/stats", stats);
app.route("/api/webhook", webhook);
app.route("/api/db/init", dbInit);

export default app;
