# VGU-13150 Certification detail — AI governance review

**Date:** 2026-12-04 · **Checklist:** `templates/governance-checklist-template.md` (4 areas, 14 checks) · **Branch / code:** `day5`, base commit 63f00db plus uncommitted changes (nothing committed)
**Reviewed by:** two independent AI reviewers (briefed with the checklist, not with my conclusions), then every finding quoted below was re-read by me in the file. The QA engineer has not yet signed off this report.

## Headline

**Counts, as the two reviewers ranked them:** 2 must-fix (both fixed), 16 should-fix (9 fixed, 7 open), 8 nits (the unfixed ones are in "Open" row 7, 8, or need no action). The counts come from my tally of the reviewers' tables, not from a tool. The unrelated reviewer-only items are marked as such below.

No must-fix finding was left open and no secret or personal data was found in the repo. The review did find **stale statements**: documents still said "no test has run", "14 gaps" and "assumed" after the runs and QA answers had changed them. The ones that were plain facts are corrected (below). One SQL-guard hole was found and closed. The open items are listed under "Open".

## Per-area result

| Area | Checks | Result |
|------|--------|--------|
| 1 Invented requirements | 1.1 – 1.3 | 1 should-fix open (TD-37), 1 should-fix open (matrix not marked "blocked by Gn" for G15 – G20). Counts and quoted values otherwise match their sources |
| 2 Unverified SQL and code | 2.1 – 2.4 | SQL clean. Guard had one hole (fixed). Run code versions partly missing (open) |
| 3 Exposed sensitive data | 3.1 – 3.3 | 3.1, 3.2 clean. 3.3 not checkable from the repo |
| 4 Overstated conclusions | 4.1 – 4.4 | 2 must-fix and 9 should-fix; the factual ones fixed (below) |

## Fixed in this review (source checked, then edited)

| Finding | Where | Fix |
|---------|-------|-----|
| Header said "No test has run" (must-fix, 4.4) | pack line 6 | Rewritten from §7: eight runs, statuses pinned as observations, A2/A3 open |
| Footer said "14 gaps" (must-fix, 4.3) | test-case footer | 20 gaps, which are answered (G2, G3, G4, G10, G15, G20), which were added after approval |
| Approval line listed the wrong open gaps; "all gaps open" | test-case lines 232, 263 | Open list now G1, G5 – G9, G11 – G14, G16 – G19 |
| "5 open: A1 – A5"; run counts and "seen once" | pack status table | A1, A2, A3, A5, A6 open; runs 1, 2, 5, 6 (API), 3, 7 (UI), 4, 8 (DB) |
| "11 `SEED_H`" skipped | pack N9, run 1 and 6 rows | 12 (API-82 – 86, 93 – 99); 12 + 3 + 1 + 1 = 17 |
| API-100/101 "only record" | pack §4 note | They assert what holds under both readings and record the rest |
| Wrong date and "run 3 repeats" in spec comments | API spec lines 41, 69 | "run 1 (12-03) and run 5 (12-04, 9 of 9), code 63f00db + uncommitted" |
| "not run" in both spec headers | API and UI spec | Now say code-reviewed 2026-12-04 and run, pointing to §7 |
| SQL guard treated `--` without a space as a comment (`1--1 INTO OUTFILE` would pass) | `utils/db/db.ts:76` | `--` is a comment only when whitespace or end of input follows, as in MySQL. Only stricter than before |

After the edits: `pnpm typecheck` clean, `pnpm trace` 0 errors, 0 warnings (103 API, 2 DB, 3 matrices). The guard change and the edits were not re-run against QA or the database.

## Open (not fixed; QA to decide or go to the PR "Known issues")

**Update, second pass (same day, at QA's request): rows 1 – 5 below are now fixed.** Row 1: "seen on QA in runs 1 and 5, not a stated requirement" in the pack, test cases and matrix (invalid and expired token statuses stay assumed). Row 2: new gap **G21** (is Email a search field?), and TD-37 is "blocked by G21". Row 3: G15 – G21 added to matrix §C, and TD-04, TD-40, TD-65, TD-78 say "blocked by G16 / G17 / G18 / G19". Row 4: N5 caveat carried into the matrix's T = 30 note. Row 5: the two earlier failed DB-02 runs are stated as not recorded in §7. `pnpm typecheck` and `pnpm trace` pass (0 errors). Rows 6 – 8 are still open. The counts in the headline are from the first pass.

| # | Check | Rank | Finding |
|---|-------|------|---------|
| 1 | 4.3 | should-fix | Pack §3, test-case G6/G7 and matrix still say 401/403/404 are "assumed" while the pack says "pinned" (pack lines 66, 89 – 94; test-case 114 – 118; matrix 323 – 324). Wording should be "seen on QA in runs 1 and 5; not a stated requirement" |
| 2 | 1.1 / 1.3 | should-fix | Matrix TD-37 expects 0 rows for an email search, "working assumption" with no gap number, but G18 and the UI spec say the search box reads "Search by Name, Email, Designation". Needs a gap and "blocked by Gn" |
| 3 | 1.3 | should-fix | Matrix §C stops at G14. TD-04, TD-40, TD-65, TD-78 still assert behaviour the test cases mark blocked by G16 – G19 |
| 4 | 4.3 / 1.3 | should-fix | N5 says the expiry threshold may be 4 – 5 months (capture date unchecked), but §8 drops that caveat and the matrix builds seed data on T = 30 |
| 5 | 4.4 / 2.3 | should-fix | Pack line 246 says "two earlier runs the same day failed" but §7 holds no such DB runs |
| 6 | 2.3 | should-fix | Runs 1 – 4 have no code version (unrecoverable); runs 5 – 8 say "63f00db + uncommitted", which is not reproducible until committed |
| 7 | 4.1 / 4.3 | nit | Pack §6 heading "Not a test run" also covers N9 – N15 (from runs); matrix row 3.3 title differs from the test case; API-89 title says "returns exactly the holders" but asserts `[]`; "Decision: yes" in §8 not attributed to a person |
| 8 | 2.4 | nit | The SQL guard has no block entries for `SLEEP`, `BENCHMARK`, `GET_LOCK`. Not writes, but could load the shared QA DB |

## What passed, and the source compared

- Counts: 77 scenarios, 26 risks, 32 API tests (API-72 – 103), 32 = 13 + 11 + 8 readiness; matrix rows sum to 87. Source: recount of the test-case file and matrix.
- Run totals 14 + 1 + 17 = 32 (run 1) and 15 + 17 = 32 (run 6). Source: pack §7.
- Certified card includes Expiring Soon (45 includes 15): same in test case G15, matrix TD-12/13, pack API-99 and N3.
- DB-02 numbers 495 / 491 / 4: same in pack §8, test-case G20 and E9.
- Expiring Soon threshold is "open" everywhere; no figure is stated as a requirement.
- Highest gap is G20 in the test-case file; the matrix cites it.
- Human decisions (G15, G20, approval) are written as QA's.
- What was not run or tested is stated: `SEED_H` tests, break-on-purpose (skipped by QA 2026-12-04), TC 4.1 red (G18, no DEF yet), three `fixme`.
- SQL: every query in `utils/db/db-queries.ts` and `scripts/db-*.mts` is a `SELECT`/`information_schema` read with `?` placeholders through `select()`. Guard checked on paper for multiple statements, case, quoted keywords, executable comments, `CALL`/`SET`/`INTO`/`FOR UPDATE`/CTE writes.
- Safety: `workers: 1`, no retries, no `.only`, `test.fail`, `expect.soft`, `waitForTimeout` or empty `catch` in `tests/`, `utils/`, `pages/`, `auth/`; write specs skip on `API_WRITE` (DB writes also on `DB_CHECKS`).
- No file claims a break-on-purpose run for VGU-13150.

## Sensitive data

- No token, JWT, bearer, cookie or password pattern in tracked files; the one pattern hit (`utils/db/db.ts`) only names env variables. No private IPs.
- `.env`, `.auth/`, `test-results/`, `playwright-report/`, `*.har` are gitignored; none is tracked; `.env` and `.auth` never appear in git history.
- The only email-like string is a reserved test-domain placeholder in the test-data matrix.
- Not repeated here: no secret or person's name is written in this report.

## Not checked

- Jira acceptance criteria, Figma and the HAR (not in the repo): anything that can only be compared with them is unchecked, not passed.
- 3.3 (was AI input cleaned before pasting): only the people who ran the sessions can say.
- Free-text names of real people, SQL text in `workflows/`, `test-cases/`, `db-schema/` (searched, not read line by line), and unpacked Playwright traces.
- Every assertion of every UI/API spec (sampled, not exhaustive); seed arithmetic in matrix rows TD-23 – TD-48; the claimed "Haiku second review" (which model ran it).
- Pack references to VGU-13148 and VGU-13149 (outside this ticket).

## Next steps for QA

1. Decide rows 1 – 5 of "Open" (wording and gaps), or send them to the PR "Known issues".
2. Commit when ready, then record the commit SHA for new runs (row 6).
3. Rotate the QA database password (see the VGU-13152 review).

## Claims this report does not make

It does not claim the tests are correct against the Jira AC, that QA has approved the deliverables, or that the changed SQL guard was exercised against a live database.

## Limits

Two AI reviewers, each reading the files once; their findings were re-checked by me only where quoted above. The VGU-13152 review is `reports/VGU-13148-certifications-governance-review.md` (its filename says VGU-13148 while its title says VGU-13152; not renamed).
