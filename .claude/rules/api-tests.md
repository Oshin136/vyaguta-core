---
paths:
  - "api-tests/**"
---

# API Test Code Conventions (`api-tests/`)

**Layout**

| Where | What | Name |
|-------|------|------|
| `api-tests/*.spec.ts` | Tests only | `<feature>.<action>.spec.ts` — `certifications.read`, `issuers.create`; `.read` = never writes to QA, `.create` = write tests (`API_WRITE=1`) |
| `api-tests/support/` | Shared code. Never contains a test | The 3 files below |

Login, roles and tokens are not here: they live in the shared `auth/` folder at the repo root (`auth/auth.ts`, `auth/login.setup.ts`), because DB and future UI tests use them too.

**Files in `support/`** — keep the number small. A new file needs a job none of these covers.

| File | Holds |
|------|-------|
| `api.ts` | Everything for talking to the API: paths and types, one client per role in `ROLES` (`auth/auth.ts`) plus `anon` with no session, the `API_WRITE` / `SEED_S` switches, the calls to each endpoint (list, create, read-back), and the list of records a run created |
| `assertions.ts` | Checks on responses (status, shape, values), and the one-line "this create must be rejected" checks |
| `test-data.ts` | Unique names and fake upload files |

**Rules**
- **Test names start with their ID** (`API-29 …`, `DB-01 …`) from the API test pack. Each ID is used in `api-tests/` and in the pack (`pnpm trace` checks).
- **Keep spec files simple.** A test reads like its row in the pack: build the input, send it, and check the one or two things this test is about.
  - Used by more than one test or file → `support/`.
  - A helper in a spec file that is more than a few lines, or that another spec has something like → move it to `support/`.
  - The same send-then-check steps in several tests become one helper (`expectIssuerRejected`, `expectCertificationRejected`).
  - The `expect` lines that say what *this* test verifies stay in the test.
- **Imports name the file they come from** (`./support/assertions`). No barrel file that re-exports everything.
- New helper → put it in the file it belongs to. If a file in `support/` grows past what one person can scan (about 400 lines), split it by job and update this table. This table is the only description of the `support/` files; the API test pack §7 points here.

Names inside the code (test titles, helpers, env settings, switches): `.claude/rules/code-names.md`.
