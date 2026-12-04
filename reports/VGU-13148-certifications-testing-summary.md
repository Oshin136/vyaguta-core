# VGU-13148 — L&D Certifications: Testing Summary

**Type:** testing update / handover · **As of:** 2026-11-30 · **Environment:** QA (`https://qa.vyaguta.lftechnology.com.np`)
**Scope:** VGU-13149 (Certifications page), VGU-13151 (Add New Certification), VGU-13152 (Add New Issuer).

Every statement below names its source in this repo. Where there is no evidence, the summary says "not tested" or "unknown" instead.

---

## 1. Headline

- **API level:** QA was tested through its API in 8 runs on 2026-11-30. The latest run of each kind passed, except for **two failures, both real defects** (DEF-1, DEF-2); the latest write run (run 5) covered only part of the write tests. A **third defect** (DEF-3) was found by reading data back.

| Area | Status | Source |
|---|---|---|
| API read tests (E1, E2, E6), as L&D, Super Admin and Employee | ✅ 37 passed, 0 failed (run 8; same as run 6) | API pack §7, Run results |
| API write tests (E3, E5), as L&D | ⚠ Run 5 covered the E3 suite and the E5 error tests only: 40 passed, **2 failed: DEF-1, DEF-2**. E5 tests not in run 5 have their latest result in run 4. API-58 failed in run 4 (firewall) and was fixed in the test; whether run 5 re-ran it isn't recorded | API pack §7, runs 4 – 5 |
| Database check (DB-01) | ✅ Passed (run 7) | API pack §7, run 7; §8 |

---

## 2. Defects found

None of these is logged in Jira yet (API pack §6.3).

| ID | What | Severity | Evidence |
|----|------|----------|----------|
| DEF-1 | An issuer can't be created without a logo (400 "Image is required"), although VGU-13152 TC 3.5 makes the logo optional | High | API-27, runs 4 – 5 |
| DEF-2 | A logo of 2 MB + 1 byte is accepted (201): the API doesn't enforce the 2 MB limit. The UI may still check it (not tested) | Medium | API-40, runs 4 – 5 |
| DEF-3 | An issuer name with an emoji is stored cut off at the emoji, while the create response shows the full name | High | Run 5, issuer id 18. Full report: `defects/VGU-13152-issuer-name-emoji-truncated-defect.md` |

---

## 3. What was tested, and how

| Item | Count | Source |
|---|---|---|
| API tests designed | 71 (API-01 – API-71), across 13 categories: positive, negative, boundary, auth, role, duplicate, idempotency, concurrency, schema, response time, pagination, security, data integrity | API pack §3, §4 |
| API tests automated | All except 3 `fixme`: API-04 (needs an expired session), API-33, API-70 (need limits no AC states). A few IDs are checked inside another test (API-36 in API-34, API-42 in API-41) | API pack §7; `tests/api-test/` |
| DB tests | 1 (DB-01), passed | API pack §8, run 7 |
| Test-data rows | 127 (VGU-13149: 81, VGU-13152: 46) | The two matrices in `test-data/` |

**Run history** (API pack §7, all 2026-11-30, before the latest uncommitted edits to `tests/api-test/`; none of those edits has been run):

| Run | What ran | Passed | Failed | Notes |
|-----|----------|--------|--------|-------|
| 1 | No credentials | 2 | 0 | Only the no-session checks could run |
| 2 | L&D, read tests | 30 | 3 | All 3 were test errors, not app bugs; tests fixed |
| 3 | L&D, read tests | 34 | 0 | |
| 4 | L&D, write specs only | 42 | 5 | 2 defects (DEF-1, DEF-2); 3 test problems, fixed |
| 5 | L&D, E3 suite + E5 error tests (not all write tests) | 40 | 2 | Only DEF-1, DEF-2 fail; DEF-3 found by reading back (seen once) |
| 6 | L&D, Super Admin, Employee, read tests | 37 | 0 | First run with all three roles |
| 7 | L&D, DB-01 | 1 | 0 | |
| 8 | L&D, Super Admin, Employee, read tests | 37 | 0 | Same as run 6; no token refresh needed |

---

## 4. Not tested

| What | Why | Source |
|---|---|---|
| Super Admin and Employee **write** tests (API-28, 44, 48, 59) | Not run with those roles | API pack status table |
| Seed dataset S tests (5): counts, expiry boundaries | They need seed dataset S (`SEED_S=1`) and have never been run | API pack §4, §7 |
| API-04, API-33, API-70 | `fixme`: they need an expired session, or limits the AC doesn't state | API pack §7 |
| 29 tests can run, but whether they pass depends on open questions | No product answers yet | API pack §4 |
| The app's own handling of attack strings | A firewall blocks them with a 403 before they reach the app | API pack N7 |

---

## 5. Next steps

1. **Log DEF-1, DEF-2 and DEF-3 in Jira.**
2. **Get answers** to A6 (should an Employee be refused the issuer list?), the name length limits (VGU-13152 G1 / VGU-13149 D3) and A4 (response-time targets) (API pack §5).
3. Run the Super Admin and Employee write tests, if leaving more `API Test …` records on QA is acceptable.

---

## 6. Claims this summary does not make

Each of these would be easy to write, and none is supported by the evidence:

| Unsupported claim | Why it's left out |
|---|---|
| "All tests pass" | Run 5 has 2 failures, both real defects (§2) |
| "Ready for release" | 3 open defects and 36 open requirement gaps |
| "Performance is acceptable" | No response-time target exists (A4). Times are only recorded |
| "Tested as L&D" | Runs 2 – 5 used a token *assumed* to be an L&D user's. If it was a Super Admin's, the read results still hold, but they say nothing about L&D-specific access (API pack §7) |
| A pass rate (e.g. "95 %") | The runs cover different subsets of tests, so one combined percentage would be misleading |
