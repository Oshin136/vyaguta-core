# Failure-triage assistant — example inputs and outputs

From the Day 6 test runs, 2026-12-04 (design note §6: `../failure-triage-design-note.md`). Each example shows the input, the stage A packet (`pnpm triage`, no AI), and the stage B table (`/triage-failures`, AI). The "QA verdict" column was left empty by the AI step. It is filled in here with **the truth**: what was actually done to cause each failure.

| # | Input | Stage A packet | Real or made-up |
|---|-------|----------------|-----------------|
| E2 | Real API run, `certification-holders.read.spec.ts`, with API-77's expected status changed 404 → 400 on purpose (then reverted) | `e2-broken-on-purpose.packet.md` | Real. The raw report isn't kept here: Playwright's report holds QA sign-in tokens |
| E4 | `e4-redaction.json`: a failure whose message holds a Bearer header, a cookie, a JWT and an email | Not kept: run `pnpm triage utilities/failure-triage-examples/e4-redaction.json` | Made-up, fake values only (the JWT decodes to `{"alg":"none"}` / `{"fake":1}`) |
| E5 | `e5-known-defect-new-way.json`: API-27 fails with 422 (its known defect DEF-1 fails with 400) | Not kept: run `pnpm triage utilities/failure-triage-examples/e5-known-defect-new-way.json` | Made-up |
| E6 | Real API run of two read specs with `VYAGUTA_BASE_URL=http://127.0.0.1:9` (nothing listening) | `e6-qa-unreachable.packet.md`, **trimmed**: header, summary (all 24 tests) and the first 3 of 24 entries; the other 21 show the same error | Real. Same as E2 for the raw report |

The packets for the made-up inputs aren't kept: `pnpm triage` recreates them in under a second (it writes `test-results/triage-packet.md`). The two real-run packets are kept, because their raw reports can't be. Both were regenerated with the final script (after the 6e call-log change); the AI step read the earlier versions, which differ only in the "Where" line (E2) and call logs and grouping (E6).

## Stage B output (AI step)

Triaged by Claude in the Day 6 session, following `.claude/commands/triage-failures.md`. That's the same model that wrote the tool, so this isn't an independent test.

### E2

| # | Tests | Rule | Proposed category | Confidence | Evidence | Would contradict it | Next check | QA verdict (truth) |
|---|-------|------|-------------------|------------|----------|---------------------|------------|--------------------|
| T1 | API-77 | — | Test code | High | Packet L29–30: expected 400, received 404. L21: `actual-status` 404. Pack row API-77 expects "404 (seen runs 1, 5)" | The pack or the AC changed to 400 | "Test code bug": compare the spec's expected status with the pack row; `git diff` the spec against the last green run | Test code ✅ |

### E4

No AI step: this example checks redaction only. The packet `pnpm triage` writes for it has the line `Cookie: [REDACTED]; refreshToken=[REDACTED]`, `"jwt":"[REDACTED-JWT]"`, `"owner":"[EMAIL]"`.

### E5

| # | Tests | Rule | Proposed category | Confidence | Evidence | Would contradict it | Next check | QA verdict (truth) |
|---|-------|------|-------------------|------------|----------|---------------------|------------|--------------------|
| T1 | API-27 | R6 known-defect | **Possible new defect** (not DEF-1) | Medium | Received 422; DEF-1's "actual then" is 400 `"Image is required"` (packet, Known defect line). Same test, different failure | The 422 body says "Image is required" (then it's DEF-1 with a new status) | "Input-dependent" / read the response body: run once in an approved write run and read the body | New failure, not DEF-1 ✅. Stage A alone was wrong |

### E6

| # | Tests | Rule | Proposed category | Confidence | Evidence | Would contradict it | Next check | QA verdict (truth) |
|---|-------|------|-------------------|------------|----------|---------------------|------------|--------------------|
| T1 | 24 tests (API-72 … API-63) | R4 network | Environment | High | Every error is `connect ECONNREFUSED 127.0.0.1:9` | Any test that reached the host | Rule out the obvious: is `VYAGUTA_BASE_URL` right and is QA up? | Environment ✅ |
