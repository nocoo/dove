# Dove

Self-hosted email relay on Hono Cloudflare Worker + Vite/React SPA with D1, `EMAIL` binding, and Resend.
Docs: [README](README.md) · [Dev & Deploy](docs/04-development.md) · [CHANGELOG](CHANGELOG.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- `bun install --frozen-lockfile` restores `.husky/`; `bun run scripts/setup-ci-env.ts` seeds `.env.test` if absent.
- Never copy `.env.local` into `.env.test`; `.env.test` needs loopback `D1_WORKER_URL`, `EMAIL_DRY_RUN=true`, `RESEND_DRY_RUN=true`, `DEV_MODE=true`.
- Run `bun run build` before `bun run test:e2e:api` (`L3`) or `bun run test:e2e:bdd` (`L4`); tests need `--env test` & unset `CLOUDFLARE_*`/`CF_*`.
- `bun run release` (authorized, on `main`) syncs version/changelog and triggers CD via `pipeline.yml`.

## Invariants

- **Auth**: CF Access JWT (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, JWKS) on dashboard; `DEV_USER` on localhost/`DEV_MODE=true` only. Webhooks use Bearer.
- **Test DB & dry-run**: `dove-db-test` is local-only (no remote `-test`). Harnesses reject remote URLs/creds and check `_test_marker` before writes.
- **Coverage**: Keep `src/server/` & `src/lib/` >=99% stmts/funcs/lines, >=96% branches; `src/client/` is `L4`-covered — never hide logic in UI.
- **Version & env**: Sync `package.json` & `src/server/lib/version.ts` (`APP_VERSION`); grep ignored `.env.local`/`.env.test` on port/URL/auth edits.
- **CD**: `pipeline.yml` owns prod deploys (`b1-build`, checks `dove.hexly.ai/api/live`); never `wrangler deploy` locally.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)).

- `L2`: `N/A` (no `vitest-pool-workers` suite); `L4` per-run persistence isolation: `planned`.
- `.husky/`: `pre-commit` runs `S1/S2/G1/L1` + `gate:routes`/`gate:pages`; `pre-push` runs `L3` + `G2` (pushed-ref isolation `planned`).

## Resources & Isolation

| Lane   | Endpoint / State                     | Boundary                                      |
| ------ | ------------------------------------ | --------------------------------------------- |
| Dev    | `127.0.0.1:7034`, `dove-db`          | Prod D1 (`remote = true`); never migrate/test |
| L3 API | Ephemeral port + temp `--persist-to` | Local SQLite, dry-run, `_test_marker` check   |
| L4 BDD | `127.0.0.1:27034`, `--env test`      | Local-only; reuses server outside CI          |
| Prod   | `https://dove.hexly.ai`              | Read-only `/api/live` unless CD authorized    |
