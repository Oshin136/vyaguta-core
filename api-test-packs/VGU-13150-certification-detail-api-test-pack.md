# VGU-13150 — Certification Detail (Holders): API Test Pack

**Tickets covered:** VGU-13150 (As an L&D user, I want to view detailed holder statuses for a specific certification so that I can monitor progress, expirations, and mandatory compliance). Epic: VGU-13148.
**Sources:** one HAR capture of the detail page (§1, A1), `test-data/VGU-13150-test-data-matrix.md` (refs **VGU-13150 TD-nn**), `test-cases/VGU-13150-certification-detail.md`, and the AC (Jira).

> **Status of this pack:** AI draft written from the test cases and the matrix. The endpoints (E7 – E10) now come from one HAR capture of the detail page (certification 21, L&D user, 2026-12-03). Eleven runs are recorded in §7 (API, UI and DB, 2026-12-03 and 2026-12-04); statuses 401 / 403 / 404 were seen on QA and pinned (§2), which is not a stated requirement (A2, A3). Not fully reviewed by QA: the code review of 2026-12-04 was done and its must-fix items fixed.

## Status at a glance

| Part | Status |
|------|--------|
| Endpoints | ✅ E7 – E10 captured once (HAR, 2026-12-03): E7 holders, E8 certification detail, E9 designations, E10 areas (§1). Still missing: Employee / no-session calls, the Recommended filter value (A6) |
| Test design | 32 tests, API-72 – API-103 (§3) |
| Automation | AI draft written 2026-12-03: 29 tests + 3 `fixme`. API runs 1, 2 (2026-12-03), 5, 6 (2026-12-04), plus UI runs 3, 7 and DB runs 4, 8 (§7); code-reviewed 2026-12-04, must-fix items fixed |
| Read-only tests | Run 1: 14 passed, 1 failed (API-89, test fixed), 17 skipped. Run 2 re-ran API-87 – API-90: passed (§7) |
| Write tests | None: the feature has no create, edit or delete (`CLAUDE.md` rule 2) |
| Defects found | 0 |
| Role tests | 403 (Employee) and 401 (no session) seen in run 1 (2026-12-03) and run 5 (2026-12-04, 9 of 9); API-73 and API-102 are `fixme` |
| Error status codes | 401 (no session), 403 (Employee), 404 (unknown id) seen on QA in runs 1 and 5 and pinned: an observation, not a stated requirement (A2, A3). Invalid-token and expired-token statuses still assumed (§2) |
| Open questions | 5 open: A1, A2, A3, A5, A6 (§5); A4 and A7 answered |

---

## 1. Endpoints

Base URL: from `VYAGUTA_BASE_URL`; QA only, never production. Same backend and gateway as the endpoints in `VGU-13148-certifications-api-test-pack.md` (E1 – E6), including the firewall that can answer attack-looking input with an HTML 403 (VGU-13148 N7).

| ID | Method & path | Purpose | Request | Response (`200`) |
|----|---------------|---------|---------|------------------|
| E7 | `GET /api/core/certifications/{id}/holders` | The holders table, the six card counts and "Showing X of X" | Query, all optional: `status` (`certified`, `inProgress`, `expiringSoon`, `overdue`, `expired`; no value = All card), `q` (search text), `designationIds` and `areaIds` (comma-separated ids, e.g. `1,4`), `requirementTypes` (seen: `MANDATORY`), `page`, `size` (the page sends `page=1&size=40`) | `{ data: [ { user: { id, fullName, email, avatarUrl, designation }, requirementType, status, deadlineDate, issuedDate, expiryDate } ], meta: { total, size, page, counts: { all, certified, inProgress, expiringSoon, overdue, expired } } }`. Dates are `YYYY-MM-DD…` strings or `null` |
| E8 | `GET /api/core/certifications/{id}` | Header of the detail page | None | `{ data: { id, name, isActive, validityDuration, issuer: { id, name, logoUrl } } }` |
| E9 | `GET /api/core/designations?size=1000` | Options of the Designation filter (and search by designation id) | `size` | `{ data: [ { id, level, name, status, description, dateCreated, lastUpdated } ], meta: { total, size, page } }` (491 designations in the capture) |
| E10 | `GET /api/core/designation-areas` | Options of the Area filter | None | `{ data: [ { id, name, description, isActive, createdAt, updatedAt, createdBy, updatedBy } ] }` (30 areas in the capture) |

**Auth:** not visible: the HAR was sanitised (no `Authorization` or cookie headers). Assumed to work like E1 – E6 (session from `/api/auth/authorize`, see the VGU-13148 pack). The browser sent `If-None-Match`, so repeat requests came back `304`: tests must send no `If-None-Match`.

**One call serves the cards, the table and the count:** `meta.counts` and `meta.total` come with every holders response (this answers A4).

---

## 2. Conventions

### Sessions

| Token | Meaning |
|-------|---------|
| `<SESSION_LD>` / `<SESSION_SUPER_ADMIN>` / `<SESSION_EMPLOYEE>` | Valid session for the role (`ROLES` in `auth/auth.ts`) |
| `<NO SESSION>` | No cookie and no `Authorization` header (`anon` client) |
| `<INVALID TOKEN>` | A malformed token, sent with the call's own `Authorization` header (no renew-and-retry) |
| `<EXPIRED SESSION>` | A session that was valid but has expired (no way to produce one yet: API-102) |

Real cookies and tokens never go into this file or the repo.

### Status codes

**Confirmed by the capture (HAR, L&D user, certification 21, 2026-12-03):** E7 returned `200`, and `304` for repeated identical requests. No error status has been seen.

| Situation | Assumed | **Actual** | Tests |
|-----------|---------|------------|-------|
| No session | 401 | **401** (run 1 and 3 repeats, 2026-12-04) | API-72 |
| Invalid token | 401 | *not run: no fixture (API-73 `fixme`)* | API-73 |
| Signed in, wrong role (Employee) | 403 (QA answer; VGU-13150 G6) | **403** (run 1 and 3 repeats, 2026-12-04) | API-74 |
| Certification that doesn't exist | 404 (QA answer; VGU-13150 G7) | **404** (run 1 and 3 repeats, 2026-12-04) | API-77 |
| **Never acceptable for any input** | **500** | | API-87 – API-92 |

**Pinned:** 401, 403 and 404 are asserted exactly (API-72, API-74, API-77). **Still assumed:** the invalid-token status (API-73, `fixme`). The expected status of a test whose status is only assumed is recorded on the first run; it is not asserted as a requirement.

### Test data

- Seed dataset **H** (matrix, Preconditions) may not exist on QA: VGU-13150 D3. Tests that need its fixed counts (95 holders on Cert H, 32 with Desig-A, and so on) are marked `SEED_H`. The switch `SEED_H=1` is listed in `.claude/rules/code-names.md` (`CLAUDE.md` § Test Environment, "Fixed counts"). Without it these tests are skipped, never failed.
- Tests without `SEED_H` check properties of whatever holders the certification has (every returned row has the picked value, pages don't repeat rows), not counts.
- Every test is read-only: no record is created, so nothing is left on QA and no write switch is needed.
- Names in the matrix (`Holder 042`, `Desig-B`) are placeholders; real users may stand in if their rules are mapped.

---

## 3. Tests

**Source** = matrix row. **Waiting on:**
- **A1** — every test: the endpoint must be captured first.
- `SEED_H` — needs seed dataset H (D3).
- A G / D / A ID — can run, but pass / fail waits on that question.
- `—` — nothing else.

### 3.1 E7 — holders of one certification (VGU-13150)

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-72 | Auth | VGU-13150 TD-05 | `<NO SESSION>` | Holders of an existing certification | 401 (seen runs 1, 5; not a stated requirement) | No holder data in the body | A1, A2 |
| API-73 | Auth | VGU-13150 TD-06 | `<INVALID TOKEN>` | Same call | 401 (assumed) | No holder data in the body | A1, A2 |
| API-74 | Authorisation | VGU-13150 TD-08 | `<SESSION_EMPLOYEE>` | Same call | 403 (seen runs 1, 5; QA answer, G6) | No holder data in the body | A1, A3 |
| API-75 | Positive | VGU-13150 TD-01 | `<SESSION_LD>` | Holders of an existing certification, no filters | 200 | A list of holders; each has the fields the table shows (names from the capture) | A1 |
| API-76 | Positive | VGU-13150 TD-02 | `<SESSION_SUPER_ADMIN>` | Same call | 200 | Same holders as API-75 | A1 |
| API-77 | Negative | VGU-13150 TD-79 | `<SESSION_LD>` | Holders of an id that no certification uses | 404 (seen runs 1, 5; QA answer, G7) | No holder data in the body | A1, G7 |
| API-78 | Positive | VGU-13150 TD-54 | `<SESSION_LD>` | Holders with no page size | 200 | At most 40 rows (QA answer: default 40; the page sends `size=40`). `meta.size` is not asserted to be 40: in the capture it was the number of rows returned (35), not the size asked for (N1) | A5 |
| API-79 | Positive | VGU-13150 TD-55 | `<SESSION_LD>` | Page size 10 | 200 | At most 10 rows | A1 |
| API-80 | Positive | VGU-13150 TD-56 | `<SESSION_LD>` | Page size 15 | 200 | At most 15 rows | A1 |
| API-81 | Positive | VGU-13150 TD-57 | `<SESSION_LD>` | Page size 20 | 200 | At most 20 rows | A1 |
| API-82 | Data integrity | VGU-13150 TD-61 | `<SESSION_LD>` | Cert H, page size 20, pages 1 – 5 | 200 | 95 different holders in total: none repeated, none missing | A1, SEED_H |
| API-83 | Positive | VGU-13150 TD-21 | `<SESSION_LD>` | Cert H, search `Holder 042` | 200 | Exactly 1 holder, named Holder 042 | A1, SEED_H |
| API-84 | Positive | VGU-13150 TD-22 | `<SESSION_LD>` | Cert H, search `Holder 04` | 200 | Exactly 10 holders, Holder 040 – Holder 049 | A1, SEED_H |
| API-85 | Positive | VGU-13150 TD-23 | `<SESSION_LD>` | Cert H, search `Desig-B` | 200 | Exactly 32 holders, all Desig-B | A1, SEED_H |
| API-86 | Positive | VGU-13150 TD-24 | `<SESSION_LD>` | Cert H, search `holder 042` and `HOLDER 042` | 200 | Both return the same single holder as API-83 | A1, SEED_H |
| API-87 | Negative | VGU-13150 TD-31 | `<SESSION_LD>` | Cert H, a 2+ character term with `%` inside, built from a real name (a single `%` is ignored, N10) | 200 | No 5xx. Rows: 0 if literal, 95 if wildcard (not asserted) | A1, G12 |
| API-88 | Negative | VGU-13150 TD-32 | `<SESSION_LD>` | Cert H, a 2+ character term with `_` inside, built from a real name (N10) | 200 | No 5xx. Rows: 0 if literal, 95 if wildcard (not asserted) | A1, G12 |
| API-89 | Security | VGU-13150 TD-33 | `<SESSION_LD>` | Cert H, search `zq'` (a single `'` is ignored, N10) | 200 | No 5xx; 0 rows | A1 |
| API-90 | Negative | VGU-13150 TD-34 | `<SESSION_LD>` | Cert H, a 2+ character term ending in `\`, built from a real name (N10) | 200 | No 5xx. Rows not asserted | A1, G12 |
| API-91 | Security | VGU-13150 TD-35 | `<SESSION_LD>` | Cert H, search `<script>alert(1)</script>` | 200 or an HTML 403 from the firewall (N7) | 0 holders when answered by the app; a firewall block is recorded as a block, not a pass | A1 |
| API-92 | Boundary | VGU-13150 TD-39 | `<SESSION_LD>` | Cert H, search of 1,000 `A` | Not 5xx (exact status TBD, G12) | No 5xx; the longest allowed text is not asserted | A1, G12 |
| API-93 | Positive | VGU-13150 TD-43 | `<SESSION_LD>` | Cert H, Area-1 | 200 | Total 50; every holder in Area-1 | A1, SEED_H |
| API-94 | Positive | VGU-13150 TD-44 | `<SESSION_LD>` | Cert H, Area-2 | 200 | Total 45; every holder in Area-2 | A1, SEED_H |
| API-95 | Positive | VGU-13150 TD-45 | `<SESSION_LD>` | Cert H, Requirement Mandatory | 200 | Total 48; every holder Mandatory | A1, SEED_H |
| API-96 | Positive | VGU-13150 TD-46 | `<SESSION_LD>` | Cert H, Requirement Recommended | 200 | Total 47; every holder Recommended | A1, SEED_H |
| API-97 | Positive | VGU-13150 TD-48 | `<SESSION_LD>` | Cert H, Designation Desig-A and Requirement Mandatory | 200 | Total 16; every holder Desig-A and Mandatory (filters combine with AND: QA answer) | A1, SEED_H |
| API-98 | Positive | VGU-13150 TD-41 | `<SESSION_LD>` | Cert H, Designation Desig-A | 200 | Total 32; every holder Desig-A | A1, SEED_H |
| API-99 | Data integrity | VGU-13150 TD-12 | `<SESSION_LD>` | Cert H, no filters | 200 | `meta.counts` (same response) read All 95, Certified 45 (includes the 15 Expiring Soon: QA answer, G15, N3), In progress 25, Expiring Soon 15, Overdue 15, Expired 10. The test must not assert that the five cards add up to All | SEED_H, G1, G15 |
| API-100 | Positive | VGU-13150 TD-42 | `<SESSION_LD>` | Cert H, Designation Desig-A and Desig-B | 200 | 64 if matching is OR, 0 if AND (not asserted) | A1, G11 |
| API-101 | Positive | VGU-13150 TD-47 | `<SESSION_LD>` | Cert H, Requirement Mandatory and Recommended | 200 | 95 if matching is OR, 0 if AND (not asserted) | A1, G11 |
| API-102 | Auth | VGU-13150 TD-07 | `<EXPIRED SESSION>` | Same call as API-75 | 401 (assumed) | No holder data in the body | A1, A2; no way to get an expired session yet |
| API-103 | Boundary | VGU-13150 TD-81 – TD-87 | `<SESSION_LD>` | One call per boundary certification (C5 – C11) | 200 | The status of the single holder at each date boundary | A1, SEED_H, G1, D1 |

---

## 4. Coverage

| Category | Tests |
|----------|-------|
| Positive | API-75, API-76, API-78, API-79, API-80, API-81, API-83, API-84, API-85, API-86, API-93, API-94, API-95, API-96, API-97, API-98, API-100, API-101 |
| Negative | API-77, API-87, API-88, API-90 |
| Boundary | API-92, API-103 |
| Auth (authentication) | API-72, API-73, API-102 |
| Authorisation (role) | API-74 |
| Other users' records | Not applicable: the page lists other people's data by design and the AC gives no ownership rule (`CLAUDE.md` rule 1) |
| Duplicate / Idempotency / Concurrency | Not applicable to a read-only call (fast typing is a UI test, VGU-13150 5.11) |
| Schema | Not separate: field checks are in API-75 once fields are captured |
| Security | API-89, API-91 |
| Data integrity / integration | API-82, API-99 |

| Readiness | Count |
|-----------|-------|
| Ready to run once A1 (the endpoint) is captured, no seed data | 13 (API-72 – API-81, API-89, API-91, API-92) |
| Need seed data only (`SEED_H`, plus A1) | 11 (API-82 – API-86, API-93 – API-98) |
| Can run, but pass / fail waits on an open question | 8 (API-87, API-88, API-90, API-99 – API-103) |
| **Total** | **32** |

---

## 5. Open questions

New to the API pack:

| ID | Question | Working assumption | Tests affected |
|----|----------|--------------------|----------------|
| A1 | **Partly answered.** E7 – E10 are known (§1). Still unknown: the call as seen by Employee, no session and a bad token; whether `requirementTypes` takes `RECOMMENDED` or `SELF` | Test requests use the parameters of §1 | All |
| A2 | Do no session and an invalid or expired token give 401? | 401 (`CLAUDE.md` rule 1) | API-72, API-73, API-102 |
| A3 | Does a signed-in Employee get 403 from the holders call? | 403 (QA answer; VGU-13150 G6) | API-74 |
| A5 | Is 40 the API's default page size when `size` is left out? The page always sends `size=40` | At most 40 rows (QA answer) | API-78 |
| A6 | **Partly answered (UI, 2026-12-03):** the Requirement filter offers Mandatory, Recommended and Self, and the table shows "Self" for the captured holders, so `SELF` = Self, not Recommended (VGU-13150 G17). The API value for Recommended is still unseen | `RECOMMENDED` (assumed) | API-95, API-96, API-101 |
| A7 | *Answered (QA, 2026-12-03):* the Certified card includes Expiring Soon on purpose (VGU-13150 G15); Expired is separate | Overlap as captured | API-99 |

**Answered:** A4 — the six counts are in `meta.counts` of the holders response — HAR capture, 2026-12-03.

**Requirement gaps from the test-case file that block tests here:** VGU-13150 G1, G6, G7, G11, G12; data questions D1, D3.

---

## 6. Findings

### 6.1 Questions the captures answered

| Question | Answer | Source |
|----------|--------|--------|
| A1 (pack) — which call returns the holders, and with which parameters? | `GET /api/core/certifications/{id}/holders` with `status`, `q`, `designationIds`, `areaIds`, `requirementTypes`, `page`, `size` | HAR, 2026-12-03 |
| A4 (pack) — are the six counts in the holders response? | Yes: `meta.counts` | HAR, 2026-12-03 |
| VGU-13150 **G3 / I10** — are the Designation and Area options all existing values? | They come from `GET /designations?size=1000` (491 entries) and `GET /designation-areas` (30 entries), not from this certification's holders | HAR, 2026-12-03 |

### 6.2 From the captures and test runs

One capture, certification 21, 35 holders, L&D user, 2026-12-03. Not a test run.

| # | Finding | Why it matters |
|---|---------|----------------|
| N1 | `meta.size` is the number of rows returned (35 with `size=40`, 10 with `size=10`), not the size requested | API-78 must not assert `meta.size` = 40 |
| N2 | `meta.counts` follow `q`, `designationIds`, `areaIds` and `requirementTypes` (e.g. `q=ann` gave All 1; `requirementTypes=MANDATORY` gave all 0), but not `status`: the other five counts stay as they were | Matches the QA answers on card counts (I3); API-99 and the card scenarios |
| N3 | `status=certified` returned 33 rows, 31 with status `certified` and 2 with `expiringSoon`: **Certified includes Expiring Soon**. Counts: All 35, Certified 33, Expiring Soon 2, Expired 2, so the five cards add up to **37, not 35**; Expired (2) is separate | **Contradicted the earlier QA answer that the five cards add up to All (I5, scenario 3.3).** QA then confirmed the overlap is intended (VGU-13150 G15); matrix and scenario 3.3 updated |
| N4 | All 35 holders have `requirementType` = `SELF` and `deadlineDate` = `null`; `requirementTypes=MANDATORY` returned 0 rows | The Mandatory / Recommended mapping is unconfirmed (A6); no Mandatory holder in the capture to see a deadline |
| N5 | The two `expiringSoon` holders have expiry dates about 4 and 5 months after the capture date (2027-04-01, 2027-05-12), if the capture was made on 2026-12-03 | The Expiring Soon threshold looks much longer than the matrix's working assumption of 30 days (G1). Capture date not checked |
| N6 | `designationIds` and `areaIds` take comma-separated ids; `requirementTypes` and `status` take names | Test requests |
| N7 | Repeated requests returned `304` because the browser sent `If-None-Match` | Tests send no `If-None-Match` |
| N8 | The HAR was sanitised: no `Authorization` or cookie headers | Auth for E7 not confirmed |
| N9 | **Run 1 (2026-12-03, read-only, no `SEED_H`):** 14 passed, 1 failed (API-89), 17 skipped (12 `SEED_H`: API-82 – 86 and 93 – 99, 3 `fixme`, API-78 too few holders, API-91 firewall block). Statuses seen: 401 (no session), 403 (Employee), 404 (unknown id); one run each, so *seen once*, not repeated | The three assumed statuses match; QA can pin them after a repeat |
| N10 | **One-character search is ignored here too:** `q=%`, `q=_`, `q=\` and `q='` each returned every holder (35 of 35) | Same behaviour as the Certifications list (VGU-13148 API-71). API-87, 88, 90 passed without testing wildcard or escape handling, and API-89 failed because it expects 0 rows. The fix is in the tests (terms of 2+ characters), not a confirmed defect; logged for G12 |
| N14 | **Run 2 (2026-12-03, after the fix):** with 2+ character terms built from a real holder's name, `ab%cd`, `a_c` and `ab\` each returned 0 rows (200), and `zq'` returned 0 rows (200). API-87, 88, 89, 90 passed | `%`, `_` and `\` look like they are matched literally, not as wildcards (the sample holder was not returned); seen once, on one certification, G12 stays open |
| N15 | The UI lists the requirement values Mandatory, Recommended and Self; the captured API value `SELF` is the Self one | API-96 now asks for `RECOMMENDED` (assumed, not seen); API-101 records `MANDATORY`, `SELF` and `MANDATORY,SELF` |
| N11 | On the test certification (the one with the most holders; id not recorded), the Certifications list showed Holders 33 while the holders call had All 35 | Equals the Expired count (2) in the HAR capture, if it is the same certification (not checked): the list's Holders seems to leave out Expired holders. Feeds VGU-13150 G14 and VGU-13149 G3 |
| N12 | `requirementTypes=SELF` returned all 35 and `MANDATORY` returned 0 on that certification | No Mandatory holder exists there, so A6 (which value is Recommended) is still open |
| N13 | The firewall answered `<script>alert(1)</script>` in `q` with an HTML 403 (API-91 skipped as a block) | Matches VGU-13148 N7; the app's own answer to that input is untested |

### 6.3 Defects

None yet.

---

## 7. Automation (Playwright)

The §3 tests are automated in `tests/api-test/people/learning-and-development/`. Test names start with the IDs above. How to write them: `.claude/rules/api-tests.md`; environment, sign-in and switches: `CLAUDE.md` § Test Environment.

| File | Covers | Writes to the environment? |
|------|--------|----------------------------|
| `certification-holders.read.spec.ts` (AI draft, code-reviewed 2026-12-04, run: §7) | E7: API-72 – API-103 | No |

**`fixme`:** API-73 (no tampered-token fixture yet; needs a `code-names.md` row first), API-102 (no way to produce an expired session yet), API-103 (G1, D1: status rules and timezone). API-100 and API-101 assert only what holds under both readings of G11 / A6 (since the 2026-12-04 code-review fix) and record the rest, and API-87, 88, 90, 92 only check "no 5xx" (G12). Tests that need more holders than a size (API-78 – API-81) skip when the environment has too few.

### Run results

| Run | Level | Code version | Credentials and switches | Passed | Failed | Skipped | Notes |
|-----|-------|--------------|--------------------------|--------|--------|---------|-------|
| 1 — 2026-12-03 | API | not recorded | L&D, Employee and no-session clients; read-only, no `SEED_H` | 14 | 1 | 17 | API-89 failed: one-character search is ignored by the API (N10); test fixed. Skipped: 12 `SEED_H`, 3 `fixme`, API-78 (too few holders), API-91 (firewall block) |
| 2 — 2026-12-03 | API | not recorded | Same, after the API-89 fix | not recorded | not recorded | not recorded | Only API-87 – API-90 are confirmed passed (N14); the totals of this run were not written down |
| 3 — 2026-12-03 | UI | not recorded | `ui` project, L&D and Employee, read-only | 26 (+ 3 sign-in setup) | 1 | 4 | TC 4.1 failed on the old 8-column expectation: 7 columns, no Email Address (G18; QA decided on 2026-12-04 this is not a defect and the test was changed to 7 columns, see run 9). Skipped: TC 1.4b (G16) and TC 8.6 (G19) `fixme`, 2 for missing data. Not repeated |
| 4 — 2026-12-04 | DB | not recorded | `db` project, L&D, `DB_CHECKS=1`, read-only | 1 | 0 | 0 | DB-02 passed. See §8 |
| 5 — 2026-12-04 | API | 63f00db + uncommitted changes | L&D, Employee and no-session clients; API-72, API-74, API-77 only, `--repeat-each=3`, read-only | 9 | 0 | 0 | 401, 403 and 404 identical in all 9 runs; pinned in the spec (§2) |
| 6 — 2026-12-04 | API | 63f00db + uncommitted changes | The whole holders spec, read-only, no `SEED_H`, after the code-review fixes (API-100, API-101 now assert) | 15 | 0 | 17 | Skipped: 12 `SEED_H`, 3 `fixme`, API-78 (too few holders), API-91 (firewall block) |
| 7 — 2026-12-04 | UI | 63f00db + uncommitted changes | `ui` project, L&D, TC 3.2, 3.5, 5.4, 6.7 only, `--repeat-each=3`, read-only | 12 (+ 3 sign-in setup) | 0 | 0 | The four tests reworked after the code review; 3 of 3 each |
| 8 — 2026-12-04 | DB | 63f00db + uncommitted changes | `db` project, L&D, `DB_CHECKS=1`, read-only; DB-02 after the code-review fix (the option list is read once it stops changing) | 1 | 0 | 0 | DB-02 passes: the filter lists exactly the 491 active designations (one read-only query, `designation`) |
| 9 — 2026-12-04 | UI | 63f00db + uncommitted changes | `ui` project, L&D, `-g "TC 4.1"` (also matched TC 4.10 and 4.11), read-only | 3 (+ 3 sign-in setup) | 0 | 0 | TC 4.1 now expects the seven columns (G18 answered by QA: not a defect); passes. Run once, not repeated |
| 10 — 2026-12-04 | API | 63f00db + uncommitted changes | Whole holders spec, L&D, Employee and no-session clients, read-only, no `SEED_H` (capstone run) | 15 | 0 | 17 | Same result as run 6. Skipped: 12 `SEED_H`, 3 `fixme`, API-78 (too few holders), API-91 (firewall block) |
| 11 — 2026-12-04 | UI | 63f00db + uncommitted changes | Whole UI spec, `ui` project, L&D and Employee, read-only (capstone run) | 27 (+ 3 sign-in setup) | 0 | 4 | Skipped: TC 1.4b (G16) and TC 8.6 (G19) `fixme`; TC 3.4c (Overdue card) and TC 3.4d (In Progress card) for missing data on the test certification. Run once, not repeated |

The Level and Code version columns were added on 2026-12-04; these runs predate them, so their code version is *not recorded* (the work was uncommitted on branch `day5`). New rows fill both.

**Not done (skipped by QA, 2026-12-04):** breaking the new and reworked tests on purpose to see them fail at their own assertion (workflow 3 step 4, API rule 17, UI rule 17). Until it is done, no test of this ticket has been seen failing for the right reason.

**Records left on the environment:** none (no test writes).

---

## 8. Database checks

**Decision: yes.** Two things the API response can't show. (1) The Designation filter should list every available designation, and the database is the list of record (DB-02, below). (2) The status cards (Certified, In Progress, Expiring Soon, Overdue, Expired) are derived from stored dates by a rule the API response doesn't explain (G1: the Expiring Soon threshold looks like about 4 – 5 months, the matrix assumes 30 days): not designed yet, it needs QA's OK, a `db-schema/` note and named queries, each shown and OK'd before it runs (`CLAUDE.md` Database Rules).

Tables and columns: `designation` (`id`, `level`, `name`, `status` bit, `description`, `date_created`, `last_updated`), read on QA 2026-12-04 with a metadata-only query.

| ID | Category | Source | Session | Steps | Expected (database and API) | Waiting on |
|----|----------|--------|---------|-------|-----------------------------|------------|
| DB-02 | Data integrity | VGU-13150 TD-40 | `<SESSION_LD>` | 1. Read every row of `designation` (id, name, active). 2. As L&D open a certification's detail page and open the Designation filter. 3. Read every option. 4. Compare by name. | The filter lists exactly the active designations of the database (duplicate names compared by count): none missing, none extra. Inactive designations must not show (QA answer, G20) | — |

**DB-02 run (2026-12-04, L&D, `DB_CHECKS=1`, read-only):** passes. The table has 495 designations (491 active, 4 inactive); the filter lists 491, exactly the active ones. The 4 inactive names are not shown (QA answer, G20). Two earlier DB-02 runs the same day failed because of the test itself, not the product (they were not written into §7 as rows when they happened, so their counts and code version are *not recorded*): the database name `Account  Finance Head` has two spaces and the browser shows one (names are now compared as shown), and the option reader also counted the page-size dropdown ("Show 10 – 40", now scoped to the filter's list). Not done (skipped by QA, 2026-12-04): breaking the test on purpose (e.g. comparing against all 495 rows).
