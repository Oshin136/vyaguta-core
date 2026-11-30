---
paths:
  - "db-tests/**"
  - "scripts/db-*.mts"
---

# DB Test Code Conventions (`db-tests/`)

The safety rules for the QA database are in the root `CLAUDE.md` ("Database Rules") and always apply. This file only covers code layout.

Database tests are kept apart from the API tests: their own folder and their own Playwright project (`db`).

| Where | What | Name |
|-------|------|------|
| `db-tests/*.spec.ts` | DB tests: call the API, then check the QA database (read-only). Run with `pnpm test:db`; need `API_WRITE=1` and `DB_CHECKS=1` | `<feature>.<action>.spec.ts`; test names start with `DB-nn` from the API test pack §8 |
| `db-tests/support/db.ts` | Read-only connection (see Database Rules): `select()` with the read-only guard, `checkDbConnection()` (`pnpm db:ping`), the `DB_CHECKS` switch | — |
| `db-tests/support/db-queries.ts` | The read-only queries DB tests use, one function per question. Table names: `db-schema/VGU-13148-certifications-db-schema.md` | — |

DB tests reuse the API clients and calls from `api-tests/support/` (import them from there). Database code never goes in `api-tests/`.

Names inside the code: `.claude/rules/code-names.md`.
