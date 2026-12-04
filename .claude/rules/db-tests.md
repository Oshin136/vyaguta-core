---
paths:
  - "tests/db-test/**"
  - "utils/db/**"
  - "scripts/db-*.mts"
---

# DB Test Code Conventions (`tests/db-test/`)

The safety rules for the QA database are in the root `CLAUDE.md` ("Database Rules") and always apply. This file only covers code layout.

Database tests are kept apart from the API tests: their own folder and their own Playwright project (`db`).

| Where | What | Name |
|-------|------|------|
| `tests/db-test/<main-header>/<sub-header>/*.spec.ts` | DB tests: call the API, then check the QA database (read-only). Run with `pnpm test:db`; need `API_WRITE=1` and `DB_CHECKS=1` | `<feature>.<action>.spec.ts`; test names start with `DB-nn` from the API test pack §8 |
| `utils/db/db.ts` | Read-only connection (see Database Rules): `select()` with the read-only guard, `checkDbConnection()` (`pnpm db:ping`), the `DB_CHECKS` switch | — |
| `utils/db/db-queries.ts` | The read-only queries DB tests use, one function per question. Table names: the feature's `db-schema/VGU-{ticket}-{feature-name}-db-schema.md` (today: `VGU-13148-certifications-db-schema.md`) | — |

DB tests reuse the API clients and calls from `utils/api/` (import them from there). A DB test that compares the database with what the page shows imports the UI `test` and page objects (`tests/ui-test/support/fixtures.ts`, `pages/`) and picks its role with `test.use({ storageState })`; the `db` project depends on `ui-setup` for that. Database code never goes in `tests/api-test/`.

Names inside the code: `.claude/rules/code-names.md`.
