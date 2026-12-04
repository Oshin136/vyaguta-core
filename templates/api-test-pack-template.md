<!--
TEMPLATE — API Test Pack
Copy to api-test-packs/VGU-{ticket}-{feature-name}-api-test-pack.md and fill in every {placeholder}.
{ticket} is the parent ticket when the pack covers several (the epic), as in CLAUDE.md "Where Files Go".
Delete these HTML comments and any section marked "(if applicable)" that doesn't apply.
Reference example: api-test-packs/VGU-13148-certifications-api-test-pack.md (5 endpoints, 71 API tests, 1 DB test, 8 runs).

Keep the section numbers: other files point to them (§1 endpoints, §7 Run results, §8 DB checks —
.claude/rules/ids.md, workflows/test-automation-workflow.md).

Before you start:
- Test cases approved (Workflow 1) and, where the feature has inputs, the test-data matrix exists.
- Real captures of every endpoint (DevTools or HAR, secrets removed). Captures stay in api-captures/ (gitignored).
  Never write an endpoint, field or status code that no capture shows — mark it as an assumption (A…).
- Draft the §3 rows with prompt 2a in prompts/prompt-library.md, then review them yourself.

IDs (.claude/rules/ids.md):
- E…, API-…, DB-…, DEF-… are unique across ALL packs: take the next free number after the highest in any pack.
- A… and N… are numbered per pack, from 1.
- pnpm trace reads the 3rd column of every API-nn / DB-nn row as Source. Keep the columns ID | Category | Source first.
  Source uses ticket + row: VGU-{ticket} TD-07, ranges VGU-{ticket} TD-12 – TD-14 (en dash, spaces).

Before you finish:
1. pnpm trace passes (names, unique IDs, every Source row exists).
2. §4 coverage lists every test once per category, and the readiness counts add up to the §3 total.
3. Every status code is either confirmed by a capture/run (with date) or listed as assumed in §2.
-->

# VGU-{ticket} — {Feature name}: API Test Pack

**Tickets covered:** VGU-{ticket} ({story}), VGU-{ticket} ({story}).
**Sources:** captures of {environment} ({date}), `VGU-{ticket}-test-data-matrix.md` (refs **VGU-{ticket} TD-nn**), `test-cases/VGU-{ticket}-{feature-name}.md`, and the AC (Jira).

## Status at a glance

<!-- Update after every run. One line per part; link to the section with the detail. -->

| Part | Status |
|------|--------|
| Endpoints | {✅ / ⏳} {n} captured (§1) |
| Test design | {n} tests, API-{first} – API-{last} (§3) |
| Automation | {In `tests/api-test/` / not started}; {n} `fixme` (§7) |
| Read-only tests | {result, run n, date} |
| Write tests | {result, run n, date — or "not run: needs API_WRITE=1 and the user's OK"} |
| Defects found | {n} (§6.3) |
| Role tests | {which roles ran, which didn't} |
| Error status codes | {confirmed / still assumed} (§2) |
| Open questions | {n} open: {A IDs} (§5) |

---

## 1. Endpoints

Base URL: {from `VYAGUTA_BASE_URL`; never production}. {Backend, gateway / firewall notes.}

| ID | Method & path | Purpose | Request | Response (`200` / `201`) |
|----|---------------|---------|---------|--------------------------|
| E{n} | `{METHOD} /api/{path}` | {what it's for, which screen uses it} | {query / body / multipart fields, as captured} | `{ data: … }` — as captured |

**Auth:** {how the browser sends the session; how the tests send it}.

---

## 2. Conventions

### Sessions

| Token | Meaning |
|-------|---------|
| `<SESSION_{ROLE}>` | Valid session for a {role} test user — one per role in `ROLES` (`auth/auth.ts`) |
| `<NO SESSION>` | No cookie and no `Authorization` header |
| `<EXPIRED SESSION>` | A session that was valid but has expired |

Real cookies and tokens never go into this file or the repo.

### Status codes

**Confirmed ({date}):** {status — when — source (capture or run n)}.

| Situation | Assumed | **Actual** | Tests |
|-----------|---------|------------|-------|
| Validation error | {400} | **{status, run n}** — or *not run yet* | API-{nn} |
| Duplicate | {409 or 400} | | |
| No session | 401 | | |
| Signed in, wrong role | 403 | | |
| **Never acceptable for bad input** | **500** | | all |

**Still assumed:** {list, with the tests that will confirm each}.

### Every write test checks the side effect

After every create, read back through a list or get endpoint that **exactly** the expected records exist: one new record on success, none on failure (`.claude/rules/api-tests.md` rules 5 – 6).

### Test data

- {What shared data the environment holds (date); check by ID and name, not total counts.}
- {Which matrix rows and fixture files each endpoint uses.}
- {Seed data needed for fixed counts, and the switch that enables those tests (if applicable).}
- {Records already left on the environment that tests must not rely on.}

---

## 3. Tests

**Source** = matrix row, test case or AC the test comes from. **Waiting on:**
- `—` — ready to run.
- `— (confirm …)` — ready to run; the first run records the real value, which replaces the assumption.
- {Seed name} — needs seed data.
- A G / D / A ID — can run, but pass / fail waits on that question.

### 3.{n} E{n} — `{METHOD} /api/{path}` (VGU-{ticket})

<!-- Cover for every endpoint, as the AC allows (CLAUDE.md rules 1 – 5; never add CRUD the AC doesn't have):
     positive · negative · boundary · auth (no session, expired / bad token) · role (allowed, refused) ·
     other users' records where records are owned · duplicate · idempotency · concurrency · schema ·
     security (injection, extra fields, upload bypass) · data integrity / read-back. -->

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-{nn} | {Positive} | VGU-{ticket} TD-{nn} | `<SESSION_{ROLE}>` | {exact request} | {status} | {exact body check; what must exist afterwards} | — |

---

## 4. Coverage

| Category | Tests |
|----------|-------|
| Positive | |
| Negative | |
| Boundary | |
| Auth (authentication) | |
| Authorisation (role) | |
| Other users' records (if applicable) | |
| Duplicate | |
| Idempotency | |
| Concurrency | |
| Schema | |
| Security | |
| Data integrity / integration | |

| Readiness | Count |
|-----------|-------|
| Ready to run | |
| Need seed data only | |
| Can run, but pass / fail waits on an open question | |
| **Total** | |

---

## 5. Open questions

New to the API pack:

| ID | Question | Working assumption | Tests affected |
|----|----------|--------------------|----------------|
| A1 | | | |

**Answered:** {A ID — answer — source (capture, run n)}.

**Requirement gaps from the test-case files that block tests here:** VGU-{ticket} G{n}, D{n}.

---

## 6. Findings

### 6.1 Questions the captures answered

| Question | Answer | Source |
|----------|--------|--------|
| VGU-{ticket} **G{n}** — {question} | {answer} | {capture / run n} |

### 6.2 From the captures and test runs

| # | Finding | Why it matters |
|---|---------|----------------|
| N1 | {behaviour seen, not in the AC} | {which gap or test it affects} |

### 6.3 Defects

<!-- Next free DEF-n across all packs. A full report goes in defects/ (Workflow 2) and is linked here. -->

| ID | Test | Steps | Expected | Actual | Severity |
|----|------|-------|----------|--------|----------|
| DEF-{n} | API-{nn} | | {from the AC / test case} | {exact response, run n} | {set by QA} |

---

## 7. Automation (Playwright)

The §3 tests are automated in `tests/api-test/`. Test names start with the IDs above. How to write them: `.claude/rules/api-tests.md`; this project's environment, sign-in and switches: `CLAUDE.md` § Test Environment.

| File | Covers | Writes to the environment? |
|------|--------|----------------------------|
| `{feature}.read.spec.ts` | E{n}: API-{nn} – {nn} | No |
| `{feature}.create.spec.ts` | E{n}: API-{nn} – {nn} | **Yes** — skipped unless `API_WRITE=1` |

**Not automated (`fixme`):** {API-nn — reason, with the gap ID}.

### Run results

<!-- One row per run, all levels in this one table (API, UI, DB). Written right after the run, never edited afterwards except to correct a fact. Workflow 3 step 4.
     Level: API, UI or DB. Code version: `git rev-parse --short HEAD`, plus "+ uncommitted changes" when `git status --short` is not empty. -->

| Run | Level | Code version | Credentials and switches | Passed | Failed | Skipped | Notes |
|-----|-------|--------------|--------------------------|--------|--------|---------|-------|
| 1 — {date} | {API / UI / DB} | {commit hash} | {roles, switches} | | | | {a verdict for every failure: test problem / defect (DEF-n) / environment / gap} |

**Records left on the environment** (no delete): {kind: ids}, all named `API Test …`.

---

## 8. Database checks

**Decision (fill in on every ticket):** DB checks needed — yes / no. Yes when the feature writes data, or a value the page shows is computed from stored data by a rule the API response can't explain. No when it only reads and every value is visible in the API response. Write the reason. If no, write "No DB checks needed: {reason}" and delete the table below. Rule: `workflows/test-automation-workflow.md` step 1.

Tests that check what the API stored, by reading the QA database — read-only, each query shown and OK'd first (`CLAUDE.md` Database Rules). Tables and columns: `db-schema/VGU-{ticket}-{feature-name}-db-schema.md`. Run with `pnpm test:db`, only with `API_WRITE=1` and `DB_CHECKS=1`.

| ID | Category | Source | Session | Steps | Expected (database and API) | Waiting on |
|----|----------|--------|---------|-------|-----------------------------|------------|
| DB-{nn} | {Data integrity} | {AC / TD row} | `<SESSION_{ROLE}>` | {numbered steps} | {per table: exact rows expected; what must be unchanged} | — |
