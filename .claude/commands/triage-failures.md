---
description: Triage every failure in a Playwright run (failure-triage assistant, stage B)
argument-hint: [path to Playwright JSON report]
---

Triage the failures of a Playwright run. Design: `utilities/failure-triage-design-note.md`. Report: $ARGUMENTS (default `test-results/api-results.json`).

1. Run `pnpm triage $ARGUMENTS`. If it exits with an error, report the error and stop: no packet means no triage. (No report file usually means the tests ran with `--reporter`, which replaces the config's JSON reporter: rerun without it.)
2. Read `test-results/triage-packet.md` only. Do **not** open `.env`, traces, screenshots, HAR files or `api-captures/`, and don't run any test or database query.
3. If the packet says "No failures to triage", say so with its counts and skip summary, and stop.
4. For each group `T1, T2 …`, read the failing spec lines the packet points to (`file:line`), and the linked `DEF-n` / `Gn` rows if you need more than the packet shows.
5. Fill one row per group:

   | # | Tests | Rule | Proposed category | Confidence | Evidence (packet line / file:line) | Would contradict it | Next check | QA verdict |

   - Categories (only these): Known defect `DEF-n` · Known gap `Gn` · Firewall block · Auth / session · Environment · Timing / flaky · Test data · Test code · Defect maybe fixed · Possible new defect · Can't tell.
   - You may disagree with the packet's rule; say why in Evidence.
   - **Known defect / gap:** compare the received result with the defect's "actual then" or the gap's text. If it fails a *different* way, it is not that defect: propose "Possible new defect" or "Can't tell". A gap marked Answered is not a reason to stay red: say so.
   - Cite a packet line or `file:line` for every claim. Confidence is High / Medium / Low.
   - Next check: one check from Workflow 2 step 4's table (`workflows/defect-investigation-workflow.md`). Never suggest rerunning a write or DB test, turning on a write switch, or querying the database: name the check and leave the decision to QA.
   - Leave "QA verdict" empty.
6. No root cause, no severity, no defect report. Rows marked "Possible new defect" or "Can't tell" go to Workflow 2 step 2 (`/defect-investigation`) once QA agrees.
7. Present the table, then stop for the QA verdicts.
