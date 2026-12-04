# VGU-13150 — Certification Detail (Holders): Summary

**Type:** testing update / handover · **As of:** 2026-12-04 · **Environment:** QA only (shared; nothing created, nothing to clean up)
**Scope:** VGU-13150, the certification detail page and its holders list (epic VGU-13148), tested at API, UI and database level, read-only.
**Code version of the latest results:** `63f00db` plus uncommitted changes on branch `day5` (nothing is committed). Runs 1 – 4 predate the code-version column; their version is not recorded.

Every statement names its source. Where there is no evidence the summary says "not tested". Sources: the API pack `api-test-packs/VGU-13150-certification-detail-api-test-pack.md` (called "pack" below, §7 = Run results), `test-cases/VGU-13150-certification-detail.md` and `test-data/VGU-13150-test-data-matrix.md`.

---

## 1. Headline

- **Passed:** on the latest code, the whole holders API spec ran with 15 passed, 0 failed (run 10); the whole UI spec ran with 27 passed, 0 failed (run 11); the database check DB-02 passed (run 8).
- **Failed:** nothing fails on the latest code. Three earlier failures were all **test problems or an out-of-date AC, not product defects** (section 3). **No defect is logged for VGU-13150.**
- **Not tested:** 12 API tests that need seed dataset H, the Overdue and In Progress card clicks, Super Admin in the UI, the status-card rule, and two Not-found/refused-page cases that wait for QA (section 5). Breaking the tests on purpose was skipped, so no test of this ticket has been seen failing for the right reason.

| Area | Status | Source |
|------|--------|--------|
| API, holders endpoint E7 (API-72 – API-103), L&D, Employee, no session | ✅ 15 passed, 0 failed, 17 skipped | pack §7 run 10 |
| UI, detail page (31 tests), L&D and Employee | ✅ 27 passed, 0 failed, 4 skipped (+ 3 sign-in setups passed) | pack §7 run 11 |
| Database check DB-02 (Designation filter vs database) | ✅ passed: filter lists the 491 active designations | pack §7 run 8, §8 |
| Status cards vs stored dates (DB check) | ⚪ not designed | pack §8 |

---

## 2. What was tested, and how

| Item | Count | Source |
|------|-------|--------|
| Test scenarios | 77 (sections 1 – 9), 26 risks, 21 gaps | test-case file |
| Test-data rows | 87 | matrix |
| API tests designed | 32 (API-72 – API-103); 29 automated, 3 `fixme` (API-73, 102, 103) | pack §3, §7 |
| UI tests | 31 in one spec: 27 passed, 4 skipped | `tests/ui-test/…/certification-detail.read.spec.ts`; pack §7 run 11 |
| DB tests | 1 (DB-02), passed | pack §8 |
| Roles | L&D and Employee at API and UI level; no session at API level. Super Admin: not tested | pack §7 |

**Run history** (pack §7; all read-only; levels are not mixed into one rate):

| Run | Level, date | Code version | Passed | Failed | Skipped | Note |
|-----|-------------|--------------|--------|--------|---------|------|
| 1 | API, 12-03 | not recorded | 14 | 1 | 17 | API-89 failed (test problem, N10) |
| 2 | API, 12-03 | not recorded | not recorded | not recorded | not recorded | API-87 – 90 confirmed passed only |
| 3 | UI, 12-03 | not recorded | 26 | 1 | 4 | TC 4.1 failed (G18, section 3) |
| 4 | DB, 12-04 | not recorded | 1 | 0 | 0 | DB-02 passed |
| 5 | API, 12-04 | 63f00db + uncommitted | 9 | 0 | 0 | API-72, 74, 77 ×3: 401, 403, 404 identical in all 9 |
| 6 | API, 12-04 | 63f00db + uncommitted | 15 | 0 | 17 | after the code-review fixes |
| 7 | UI, 12-04 | 63f00db + uncommitted | 12 | 0 | 0 | TC 3.2, 3.5, 5.4, 6.7 ×3 after rework |
| 8 | DB, 12-04 | 63f00db + uncommitted | 1 | 0 | 0 | DB-02 after the code-review fix |
| 9 | UI, 12-04 | 63f00db + uncommitted | 3 | 0 | 0 | TC 4.1 (7 columns), 4.10, 4.11 |
| 10 | API, 12-04 | 63f00db + uncommitted | 15 | 0 | 17 | whole spec, capstone run |
| 11 | UI, 12-04 | 63f00db + uncommitted | 27 | 0 | 4 | whole spec, capstone run |

(Sign-in setup tests, 3 per UI run, are not counted in the UI figures.)

---

## 3. Failure analysis

| Failure | What it was | Verdict | Who decided | Source |
|---------|-------------|---------|-------------|--------|
| API-89 (run 1) | One-character search terms are ignored by the API: `q=%`, `q=_`, `q=\`, `q='` each returned every holder (35 of 35). The test expected 0 rows | **Test problem**, fixed (terms of 2+ characters). The ignored one-character search is logged as an observation for G12, not a confirmed defect | AI, repeated by run 2 (API-87 – 90 passed) | pack N10, N14 |
| TC 4.1 (run 3) | The page has seven columns, no Email Address; the AC lists eight | **Not a defect: the AC is out of date.** G18 answered, test changed to seven columns, TC 4.9 and TD-71 removed | **QA, 2026-12-04** | test-case G18; pack §7 runs 3, 9 |
| DB-02 (two runs before run 8) | A database name with a double space (the browser shows one) and the page-size dropdown counted as filter options | **Test problems**, fixed in the test. Their counts and code version were not recorded | AI; green in run 8 | pack §8 |

Code-review fixes made on 2026-12-04 (not failures): the card counts are now worked out from the holders themselves, the "nothing changed" waits check for a request in flight, API-100 / API-101 assert what holds under both readings of G11 / A6, and 401 / 403 / 404 are pinned after 3 repeats. Re-run in runs 5 – 8 and 10 – 11.

---

## 4. Defects found

None logged for VGU-13150 (pack §6.3). The things that look like defects but are not confirmed are in "Open questions" below (G16, G19).

---

## 5. Not tested

| What | Why | Source |
|------|-----|--------|
| 12 API tests: API-82 – 86, API-93 – 99 | They need seed dataset H (`SEED_H=1`), which does not exist on QA (D3); never run | pack §7 run 10 |
| TC 3.4c (Overdue card) and 3.4d (In Progress card) | No such holders on the test certification (skipped for data) | run 11 |
| TC 1.4b (Employee direct URL), TC 8.6 (unknown id as L&D) | `fixme`: the page shows something other than the QA answer; waiting for QA (G16, G19) | test-case file; run 11 |
| API-73, API-102, API-103 | `fixme`: no tampered-token or expired-session fixture; status rules and timezone undefined (G1, D1) | pack §7 |
| API-78, API-91 | API-78 skipped (too few holders); API-91 skipped (firewall blocks the attack string before the app) | pack §7 |
| Super Admin in the UI; Overdue / Expiring Soon rule | Not run with that role; the status rule is G1 (the capture suggests a threshold of 4 – 5 months, N5, capture date unchecked) | pack §5, §8 |
| Breaking tests on purpose | Skipped by QA on 2026-12-04 | pack §7 |
| Status cards against stored dates (DB) | Not designed; needs QA's OK and a schema note | pack §8 |

---

## 6. Open questions that block tests (most important first)

1. **G1** — what defines each status and the Expiring Soon threshold (blocks API-103 and the seed boundaries).
2. **G16 / G19** — what the Employee and the unknown-id page should show (two `fixme` UI tests).
3. **G5 – G9, G11 – G14, G17, G21** — e.g. OR or AND for several filter values (G11), whether Holders equals the All card (G14), whether Email is searchable (G21).
4. **D3** — can seed dataset H be created on QA? It decides whether 12 API tests ever run.

14 of the 21 gaps are open; 7 are answered (G2, G3, G4, G10, G15, G18, G20). QA's answers for the 401 / 403 / 404 statuses were seen, not stated in the AC (A2, A3). No gap has been posted on Jira.

---

## 7. Side effects on shared environments

None. No test writes (the feature has no create, edit or delete). One read-only database query for DB-02 and one metadata query on the `designation` table (pack §8). The QA database password was printed in an earlier session and must still be rotated.

---

## 8. Next steps, in priority order

1. QA verdicts on G16 and G19, then on G1.
2. Answer or park D3; if seed H cannot exist, mark its 12 tests "not run" for good.
3. Commit the work so new runs carry a reproducible code version.
4. Break-on-purpose proof for the reworked tests (skipped so far).
5. Post the gap list on Jira (needs the Atlassian connector signed in via `/mcp`).

---

## 9. Claims this summary does not make

| Unsupported claim | Why it's left out |
|-------------------|-------------------|
| "All tests pass" | 17 API and 4 UI tests did not run, and 12 of them can't without seed H |
| "The detail page is correct" | The expected values come from the test cases and QA answers, and 14 gaps are still open; the AC itself is partly out of date (G18) |
| "Ready for release" | Open gaps on status rules, refused pages and filters; no Super Admin run |
| A pass rate (e.g. "100 %") | The runs cover different subsets, levels and code versions |
| "The tests catch real bugs" | No test of this ticket was seen failing on purpose |
| "401 / 403 / 404 are the specified statuses" | They were seen on QA and pinned; the AC gives none (A2, A3) |
| "The status cards are right" | The status rule is not defined (G1) and the cards were not checked against the database |

---

## Limits

One shared QA environment; one certification (the one with the most holders) for most tests; UI runs once per test except the reworked ones (×3); code uncommitted; AI drafted the tests and the AI-assisted work was code-reviewed by AI, with QA verdicts only where marked "QA".
