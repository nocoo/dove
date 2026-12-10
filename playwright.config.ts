import { defineConfig } from "@playwright/test";

/**
 * Playwright configuration for L3 BDD E2E tests.
 *
 * Uses port 27034 (isolated from dev=7034 and L2=17034).
 * Auth is bypassed via localhost detection (no CF Access on localhost).
 *
 * D1 isolation: `cf dev --mode test` uses dove-db-test (local SQLite in dev,
 * separate database id from production). Email sending is disabled via
 * EMAIL_DRY_RUN + RESEND_DRY_RUN env vars.
 */
export default defineConfig({
	testDir: "./e2e/bdd",
	globalSetup: "./e2e/bdd/global-setup.ts",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : 2,
	reporter: "html",
	use: {
		baseURL: "http://localhost:27034",
		trace: "on-first-retry",
		headless: true,
	},
	webServer: {
		command: [
			"EMAIL_DRY_RUN=true",
			"RESEND_DRY_RUN=true",
			"DEV_MODE=true",
			"RESEND_API_KEY=re_test_placeholder_not_used",
			"RESEND_FROM_DOMAIN=test.example.com",
			// Invoke vite directly (instead of `cf dev`, which spawns vite detached in a new
			// process group that survives Playwright's SIGKILL teardown and holds stdio open).
			"npx vite dev --mode test --host 127.0.0.1 --port 27034 --strictPort",
		].join(" "),
		port: 27034,
		reuseExistingServer: !process.env.CI,
		timeout: 60_000,
		gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
	},
});
