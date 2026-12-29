# Dove

Self-hosted email relay on Hono Cloudflare Worker + Vite/React SPA with D1, `EMAIL` binding, and Resend.
Docs: [README](README.md) · [Dev & Deploy](docs/04-development.md) · [CHANGELOG](CHANGELOG.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- `bun install --frozen-lockfile`; `git config core.hooksPath .githooks` activates zero-dep hooks; `bun run scripts/setup-ci-env.ts` seeds `.env.test` if absent.
- Bun 1.5 native toolchain (`bunfig.toml`): `bun run check` (`bun fmt --check --no-script && bun lint --no-script --max-warnings=0 && bun run typecheck`), `bun run test:coverage` (`bun test` + `src/__tests__/preload.ts` for `cloudflare:email`).
- Cloudflare CLI (`cf@1.0.0`) + Build Output v1 (`cloudflare.config.ts`, `.cloudflare/output/v1/workers/default/`):
  - `bun run dev` (`cf dev`) runs on `127.0.0.1:7034` against prod D1 (`dev.remote = true`); for local test dev use `bunx cf dev --mode test -- --host 127.0.0.1 --port 7034 --strictPort`.
  - `bun run cf:typegen` (`cf workers types`) emits `.cloudflare/types/index.d.ts` (included in `bun run typecheck`).
  - `bun run build` (`cf build`) produces `.cloudflare/output` (`b1-build` artifact); `bun run deploy:check` runs `cf deploy --prebuilt --dry-run`.
  - Secrets: `cf workers secrets update <KEY> --worker dove`; logs: `cf observability tail --worker dove`; D1 migrations: `cf d1 migrations apply 2a8b6614-2c00-4891-863e-df80d22a2421 --dir migrations`.
- Never copy `.env.local` into `.env.test`; `.env.test` needs loopback `D1_WORKER_URL`, `EMAIL_DRY_RUN=true`, `RESEND_DRY_RUN=true`, `DEV_MODE=true`.
- Run `bun run build` before `bun run test:e2e:api` (`L3`) or `bun run test:e2e:bdd` (`L4`); tests use `--mode test` & require unset `CLOUDFLARE_*`/`CF_*`.
- `bun run release` (authorized, on `main`) syncs version/changelog and triggers CD via `pipeline.yml`.

## Invariants

- **Auth**: CF Access JWT (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, JWKS) on dashboard; `DEV_USER` on localhost/`DEV_MODE=true` only. Webhooks use Bearer.
- **Test DB & dry-run**: `dove-db-test` is local-only (no remote `-test`). Harnesses reject remote URLs/creds and check `_test_marker` before writes.
- **Coverage**: Keep `src/server/` & `src/lib/` >=99% stmts/funcs/lines, >=96% branches; `src/client/` is `L4`-covered — never hide logic in UI.
- **Version & env**: Sync `package.json` & `src/server/lib/version.ts` (`APP_VERSION`); grep ignored `.env.local`/`.env.test` on port/URL/auth edits.
- **CD**: `pipeline.yml` owns prod deploys (`b1-build` -> `.cloudflare/output`, `deploy-cli: cf`, checks `dove.hexly.ai/api/live`); never run `cf deploy` locally without `--dry-run`. For `/api/live` and monitoring setup, use `system1-live`.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)).

- `L1` coverage gate: `bun test` LCOV omits `BRF/BRH` branch records and ignores `/* v8 ignore */`; `base-ci` `bun-test` enforces aggregate `LF/LH >= 90%` and `FNF/FNH >= 90%` plus `source-globs` unimported-file check.
- `S2` lint gaps vs Biome: `bun lint` lacks CSS/HTML rules (`css/*`, `html/*`), `performance/noDelete`, and `security/noSecrets` (covered by `G1` `gitleaks`).
- `L2`: `N/A` (no `vitest-pool-workers` suite); `L4` per-run persistence isolation: `planned`.
- `.githooks/`: `pre-commit` runs `gitleaks git --staged`, `bun fmt --staged`, `bun lint --staged`, and index snapshot `typecheck`/`gate:routes`/`gate:pages`/`test:coverage`; `pre-push` runs `L3` + `G2` (pushed-ref isolation `planned`).

## Resources & Isolation

| Lane   | Endpoint / State                        | Boundary                                            |
| ------ | --------------------------------------- | --------------------------------------------------- |
| Dev    | `127.0.0.1:7034`, `dove-db`             | Prod D1 (`dev.remote = true`); never migrate/test   |
| L3 API | Ephemeral port + temp `CF_PERSIST_TO`   | Local SQLite (Miniflare 5), dry-run, `_test_marker` |
| L4 BDD | `127.0.0.1:27034`, `cf dev --mode test` | Local-only; reuses server outside CI                |
| Prod   | `https://dove.hexly.ai`                 | Read-only `/api/live` unless CD authorized          |
