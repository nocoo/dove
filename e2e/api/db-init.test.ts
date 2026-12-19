/**
 * E2E: POST /api/db/init — Schema initialization endpoint.
 *
 * Real HTTP against running dev server on port 17034.
 * Server runs in development mode, so this endpoint is allowed.
 * Schema uses IF NOT EXISTS, so it's idempotent.
 */
import { describe, expect, test } from "bun:test";
import { get, post, parseJson } from "./helpers";

describe("POST /api/db/init", () => {
  test("initializes schema in non-production (idempotent)", async () => {
    const response = await post("/api/db/init");

    expect(response.status).toBe(200);
    const body = await parseJson<{ ok: boolean; statements: number }>(response);
    expect(body.ok).toBe(true);
    expect(body.statements).toBeGreaterThan(0);
  }, 30_000); // Schema init touches D1 with 17+ statements — allow extra time
});

describe("GET /api/db/init/marker", () => {
  test("returns the test-db marker after schema init", async () => {
    const response = await get("/api/db/init/marker");
    expect(response.status).toBe(200);
    const body = await parseJson<{ environment: string | null; runId: string | null }>(response);
    expect(body.environment).toBe("test");
    expect(body.runId).toBe(process.env.DOVE_TEST_RUN_ID);
    expect(body.runId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
