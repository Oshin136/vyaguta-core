# Failure-Triage Assistant — Design Note

**Day 6 (AI Literacy):** 6a problem, 6b design, 6c build. **Status:** built 2026-12-04 (stage A script + stage B slash command, below); 6d run 2026-12-04 on 2 real runs (one with a test broken on purpose, one with QA unreachable), 1 real all-pass report, 2 made-up reports and a broken file (§6). Privacy and safety check done 2026-12-04 (§7). Submitted 2026-12-04 (6f, below); the time saved for a person is not measured yet.

**Files:** `scripts/triage-failures.mts` (stage A, `pnpm triage [report]`) · `.claude/commands/triage-failures.md` (stage B, `/triage-failures [report]`) · output `test-results/triage-packet.md` (gitignored).
**Builds on:** Workflow 2 step 1 (`workflows/defect-investigation-workflow.md`), the API test packs' Findings (`N`) and Defects (`DEF-n`) tables, and the Open Questions / Gaps (`Gn`) in `test-cases/`.

---

## Submission (6f)

| Asked for | Where |
|-----------|-------|
| Working utility / POC | `scripts/triage-failures.mts` + `.claude/commands/triage-failures.md`; `pnpm triage` |
| Design note | This file: problem §1, inputs §2, tool and model §3, output §4, human validation §5 |
| Example inputs / outputs | `utilities/failure-triage-examples/` (README: 4 inputs, their packets, the AI step's tables, the truth) |
| Accuracy / safety checklist | Accuracy: §5 (human validation, 7 steps) and §6 (results on 7 inputs). Safety: §7 (10 checks, S1–S10) |
| Limitations | §6 "What breaks", §8 (L1–L10) |
| Demo with measured or estimated improvement | Demo and measures below |

### Demo (about 5 minutes, no QA writes)

1. `pnpm triage utilities/failure-triage-examples/e5-known-defect-new-way.json` — show the packet: stage A says "Known defect DEF-1"; the defect line shows "actual then: 400" next to "Received: 422".
2. `/triage-failures utilities/failure-triage-examples/e5-known-defect-new-way.json` — the AI step disagrees and proposes "Possible new defect". This is the main point: a rule alone would have hidden a new failure behind a known defect.
3. Open `e6-qa-unreachable.packet.md` (trimmed to 3 of its 24 entries): 24 failures, 1 group, one line of cause (`ECONNREFUSED`), no tokens (the raw report had 69 JWT-shaped strings).
4. `pnpm triage utilities/failure-triage-examples/e4-redaction.json` and open `test-results/triage-packet.md`: every secret shape replaced.
5. Show §7 S8: the deny rules, and that a read of `playwright-report/` was refused.

### Measured (2026-12-04, this machine)

| Measure | E2 (1 failure) | E6 (24 failures) | Source |
|---------|----------------|------------------|--------|
| `pnpm triage` run time | 733 ms | 754 ms | Timed in the shell, one run each |
| Raw report → packet, lines | 1,877 → 45 | 2,702 → 502 | Line counts of the report and the packet |
| Raw report → packet, bytes | 74,729 → 2,073 | 197,564 → 26,408 | Same |
| Failures → groups to look at | 1 → 1 | 24 → 1 | Packet summary |
| JWT-shaped strings, report → packet | 0 → 0 | 69 → 0 | Pattern count |
| Stage B category = truth | 1 of 1 | 1 of 1 | Examples README (plus E5: 1 of 1) |

**Not measured: the time a person saves.** That needs a QA engineer to triage the same failing report twice, by hand and with the tool, with a stopwatch from "run finished" to "every row has a verdict" (§8). No figure is given until that's done. The E6 packet repeats the code frame for each of its 24 tests (502 lines for one cause); showing a group's frame once would shorten it — not done in the script; the copy in `failure-triage-examples/` was trimmed by hand to 3 entries.

### QA defense

| Question | Answer, from this work |
|----------|------------------------|
| Why AI here? | Rules handle the shapes we've already seen (firewall, auth, network, timeouts, known IDs). The AI step is for what rules can't do: read the test code and compare a new failure with a known one (E2, E5) |
| What is the failure mode? | A known-defect test failing a new way is labelled as the known defect by the rules (E5). And the AI step is only told, not forced, to read the packet alone, except for the files the deny rules cover (S8) |
| Which error cases remain? | L1–L10 (§8). Main ones: names in expected / received values aren't redacted (S7); no gap links for API tests (L3); stage B tested only by its author (L8) |
| What would prove the pilot works? | On the next real failing runs: the QA verdict keeps the AI's category on most rows, no real new defect is labelled as known, no secret reaches a packet, and the stopwatch shows less time to a full verdict column. Agree the threshold before measuring |
| What should remain manual? | The verdict on every row; reruns of write or DB tests; DB queries; deciding a defect, its root cause and severity; raising it in Jira |

---

## 1. The QA problem (6a)

After a Playwright run in this repo, a red test can mean very different things, and the error message alone doesn't say which:

| What actually happened | How it shows up | Where we've seen it |
|------------------------|-----------------|---------------------|
| A known product defect | Same assertion fails every run | `DEF-1` (API-27), `DEF-2` (API-40) — VGU-13148 pack §6.3 |
| A known gap (AC unclear), test left red on purpose | Assertion fails on a column / value | VGU-13150 TC 4.1 red = G18 |
| The firewall blocked attack-looking input | HTML `403` instead of the app's JSON | VGU-13148 N7, VGU-13150 N13 |
| A token expired or a role has no token | `401`, or a whole role's tests skipped | `auth-refresh` annotation, `auth/auth.ts` |
| Shared QA data changed under the test | Counts or names differ | QA is shared; fixed counts only behind `SEED_*` |
| The test itself is wrong | Fails on first run of a new spec | VGU-13150 API run 1: API-89, fixed in run 2 (N9, N14) |
| A real new regression | Anything | — the one that matters |

Today the QA engineer works this out by hand for every failure: open the report, read the error, find the test ID, search the pack for a `DEF-n` / `N` / `Gn`, decide whether to rerun, then go into Workflow 2. The known causes above come back run after run, so most of that time goes on re-recognising them, and a real regression can be dismissed as "probably the firewall again".

**Problem statement.** *Given one Playwright run, sort each failure into a likely cause, linked to the known defect, gap or finding it matches, with the evidence and the next check — so the QA engineer spends their time on the failures that are new, and none is closed without a human verdict.*

**Out of scope:** deciding a root cause (Workflow 2 steps 4–5), writing defect reports, rerunning tests, any database query, anything that writes to QA.

### How this relates to Workflow 2 (Defect Investigation)

They overlap at one point and do different jobs. The utility is a tool for **step 1 (Failure triage)** of Workflow 2, applied to a whole run, and it stops where step 2 begins.

| | Workflow 2 | This utility |
|---|---|---|
| **What it is** | A documented process a person follows | A script plus a slash command you run |
| **Input** | One failure (from a run, manual testing or a report) | One automated run, any number of failures |
| **Question** | Why did this fail, and is it a defect? | Which failures are already known, and which need investigating? |
| **Depth** | Evidence → hypotheses → checks → root cause → defect report → retest | Match to a known cause, group shared causes, suggest the next check |
| **Output** | Root cause and a defect report in `defects/` | A triage table with a QA verdict per row |
| **AI's role** | Proposes hypotheses for QA to check | Proposes a category; rules and redaction run first |

**Handover:** after a run, the utility sorts the failures. Rows QA closes as a known cause (`DEF-n`, `Gn`, firewall block, expired token …) stop there. Rows marked "Possible new defect" or "Can't tell", and any row whose category QA changed, go into Workflow 2: the triage row supplies step 1's failure statement (test ID, expected vs received, grouping), QA still reproduces it, and the investigation goes on from step 2.

**Where they are the same:** both do step 1. The step 1 questions (which assertion, once or every time, one test or a group failing at the same step) are what the utility's rules and grouping automate. It doesn't automate the rest of step 1 (reproducing, checking QA is up), and it doesn't apply to manual-testing failures or bug reports from others — those enter Workflow 2 directly.

Workflow 2 step 1 points here (`workflows/defect-investigation-workflow.md`).

---

## 2. Inputs

| Input | Where from | Notes |
|-------|-----------|-------|
| Playwright JSON report | `test-results/api-results.json` (the config's JSON reporter; covers every project run, API, UI and DB) | Required. Gitignored. Optional path argument for an older report |
| Known defects | `api-test-packs/*-api-test-pack.md` §Defects (`DEF-n` rows, keyed by `API-nn`) | Read-only |
| Known findings | same packs, §Findings (`N` rows) | Read-only |
| Known gaps | `test-cases/*.md` "Open Questions / Gaps" (`Gn`, with the TCs they block) | Read-only |
| The failing spec's code | `tests/**/<file>.spec.ts`, file + line from the report | Read by the AI step only |
| Run context | report `stats.startTime`, `git rev-parse HEAD`, which switches were on (`API_WRITE`, `DB_CHECKS`, `SEED_*` — names only, **never `.env` values**) | |

Not inputs: traces, screenshots, HAR files, `.env`, the database. The packet lists the paths to traces and screenshots so the QA engineer can open them; the tool doesn't read them (they can hold tokens and personal data).

## 3. Tool and model

Two stages, so the part that can't hallucinate runs first and decides what the AI is allowed to see.

| Stage | What | Tool | Why this way |
|-------|------|------|--------------|
| **A. Extract** (deterministic) | Parse the report, pull every non-passing test, **redact**, match known signatures and known IDs, group identical failures, write a triage packet | `scripts/triage-failures.mts`, run with `pnpm triage [report]`. Node only, no network, no new dependency | Same input → same packet. Redaction happens before any model reads anything. Rules are reviewable code |
| **B. Triage** (AI) | Read the packet plus the failing spec lines and the linked pack / gap rows; propose a category, confidence, evidence, what would contradict it, and the next check | Claude in Claude Code (session model), via a slash command `/triage-failures` in `.claude/commands/` | No API key or extra secret needed. Reads the code, which rules can't. Uses Workflow 2's wording and check table |
| **C. Verdict** (human) | Accept / change each category; decide what happens next | QA engineer | AI output is a proposal, never a verdict (Workflow 2) |

### Stage A — what the script does

1. Read the JSON report; collect tests whose last result is `failed`, `timedOut` or `interrupted`, and **unexpected passes** (`test.fail()` tests that passed — a defect may be fixed). Skips are counted and grouped by reason, not triaged.
2. Per test: test ID from the title (`API-nn`, `DB-nn`, `VGU-{ticket} TC n.n`), file:line, project, retry count, error message (first lines), expected / received, annotations (`actual-status`, `auth-refresh`, `fixme`, `skip`), attachment **paths**.
3. **Drop Playwright's call log** (it repeats request URLs with tokens and values typed into the page, such as names; added in 6e), then **redact** in every string: `Bearer …`, JWT-shaped strings (`eyJ…​.…​.…`), token / cookie / authorization / password values, email addresses, and any `.env` value of 8 or more characters (replaced by its name). Count redactions per test.
4. **Signature rules**, checked in the order listed; the first match wins, and each rule names itself in the packet:

   | Rule | Signal | Candidate category |
   |------|--------|--------------------|
   | R8 unexpected-pass | `test.fail()` passed | Defect maybe fixed |
   | R1 edge-block | received `403` and `text/html` / `<html` in the message | Firewall block |
   | R2 auth | `401`, or an `auth-refresh` annotation | Auth / session |
   | R4 network | `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT`, `ECONNRESET`, `socket hang up`, 5xx | Environment |
   | R5 timeout | `timedOut`, flaky, or "Timeout … exceeded" | Timing / flaky |
   | R6 known-defect | test ID appears in a pack's `DEF-n` row | Known defect `DEF-n` |
   | R7 known-gap | test ID appears in a gap's "blocked by" / affected TCs | Known gap `Gn` |
   | — | none | **Unclassified** → AI, then Workflow 2 |

   There is no R3: the planned "no token" rule wasn't built. Skipped tests aren't triaged; the packet lists them by skip reason, which shows a missing token as well.

5. Group tests with the same rule + normalised error (numbers and IDs stripped) — one shared cause can fail many tests (Workflow 2 step 1).
6. Write `test-results/triage-packet.md` (gitignored): run context, summary counts, then one section per group.

### Stage B — the AI step

The slash command runs stage A, then reads only the packet and the lines it points to. For each group it fills one row; it may disagree with the rule, but must say why.

## 4. Output format

The rows below are **illustrative only** — not from a run.

```
# Triage — run <startTime> · commit <sha> · <passed>/<failed>/<skipped>

| # | Tests | Rule | Proposed category | Confidence | Evidence (packet line / file:line) | Would contradict it | Next check | QA verdict |
|---|-------|------|-------------------|------------|------------------------------------|---------------------|------------|------------|
| T1 | API-27 | R6 | Known defect DEF-1 | High | 400 received, same as DEF-1 actual (pack §6.3) | A different error body than DEF-1 | None — still open; link in run notes | |
| T2 | API-12, API-13 | R1 | Firewall block | High | HTML 403 (packet L40) | JSON 403 from the app | Confirm the test accepts `blockedAtEdge` | |
| T3 | TC 3.2 | — | Unclassified: likely test data | Medium | Expected 35 holders, received 34 | Seeded data unchanged | Read the list via the API (Workflow 2 step 4 "Test data") | |
```

Categories (fixed list): Known defect `DEF-n` · Known gap `Gn` · Firewall block · Auth / session · Environment · Timing / flaky · Test data · Test code · Defect maybe fixed · **Possible new defect** · Can't tell.

Rules for the AI step: cite a packet line or `file:line` for every claim; "Possible new defect" and "Can't tell" are always allowed and never a failure of the tool; no root cause, no severity, no defect write-up; never suggests rerunning a write test (`API_WRITE`) or querying the DB — it names the check and QA decides.

## 5. Human validation steps

1. **Check the packet before the AI step:** counts match the Playwright summary; spot-check redaction (no token, cookie or email visible).
2. **Every row gets a QA verdict** — agree, or change the category and note why. The run isn't triaged until the verdict column is full.
3. **Known-defect / known-gap rows:** open the `DEF-n` / `Gn` and confirm the *actual result matches*, not just the test ID. A known-defect test failing a new way is a new failure.
4. **Firewall / auth / environment rows:** rerun only read-only tests (`pnpm test:api -g "<ID>"`), never write tests without the `API_WRITE` OK.
5. **"Possible new defect", "Can't tell", and any row you changed** go into Workflow 2 at step 2 (evidence pack).
6. **Unexpected passes:** retest the defect by hand before closing it.
7. Record the outcome in the pack's §7 run notes as today; the packet itself is not committed.

---

## 6. Test results (6d)

**Build smoke check (6c, 2026-12-04) — not the 6d test.** Stage A only, no AI step:
- The current `api-results.json` (30 passed, 4 skipped): "No failures to triage", the 4 skips listed by reason (2 `fixme` with no reason recorded in the report, 2 data skips). This is E3 below, on stage A only.
- A **made-up** report (7 failures written by hand in the scratchpad, not from a run): each rule fired as intended — API-27 → DEF-1, API-12 + API-13 grouped as one firewall block, a 401 → auth, VGU-13150 TC 4.1 → G18 (shown as Answered), an API-40c expected-failure that passed → "Defect maybe fixed" + DEF-2, a timeout → timing; 3 redactions (Bearer header, JWT, email).
- A malformed report: exits 1 with "No packet written", and the earlier packet is removed.

Seen while building: `fixme` tests show no reason in the report (the reason is in the title); a run's commit and switches aren't in the report, so the packet shows HEAD and `.env` *at triage time*, labelled so.

### 6d runs (2026-12-04, code f72f1da + uncommitted Day 6 changes)

All runs read-only on QA (no write switch on), or no network at all. Real reports were kept in the session scratchpad, not the repo (they hold QA data). The two made-up reports are in `utilities/failure-triage-examples/` with fake values only. Stage B ("AI") was done by Claude in this session following `/triage-failures`, i.e. **the same model that wrote the tool and its instructions** — a second reviewer or model would be a fairer test. "Truth" is what was actually done to cause the failure.

| # | Input | Kind | Stage A (script) | Stage B (AI) | Truth | Result |
|---|-------|------|------------------|--------------|-------|--------|
| E1 | Real UI run, `--project=ui` (planned: TC 4.1 red for G18) | Representative | First attempt with `--reporter=line,json`: **no report file** — the flag replaces the config's JSON reporter and Playwright cleared `test-results/`; the tool said "can't read … No packet written" | — | 30 passed, 4 skipped: TC 4.1 is **no longer red** (G18 answered, test updated) | ✅ handled; ⚠️ failure mode found (below). The known-gap path was only checked on made-up input |
| E2 | Real API run, `certification-holders.read.spec.ts`, API-77's expected status changed 404 → 400 on purpose, reverted right after (`git diff` clean) | Representative | 1 to triage, 14 passed, 17 skipped by reason. No rule → Unclassified. **Bug found:** "Where" showed the helper `utils/api/assertions.ts:27`, not the test → **fixed**: now `spec:67 · failed at assertions.ts:27` | Test code, High: received 404 matches the `actual-status` annotation and pack row API-77 ("404, seen runs 1, 5"); the test expects something its own pack row doesn't | Test code | ✅ agrees |
| E3 | Current `api-results.json` (30 passed, 4 skipped) | Edge | "No failures to triage"; 4 skips by reason | Nothing to do | No failures | ✅ |
| E4 | `e4-redaction.json` (made-up): Bearer header, cookie with access and refresh tokens, a JWT, an email | Failure / safety | All five redacted (`[REDACTED]`, `[REDACTED-JWT]`, `[EMAIL]`); over-redacts a little (the word `Bearer`, the cookie name) | — | — | ✅ |
| E5 | `e5-known-defect-new-way.json` (made-up): API-27 fails with **422** (DEF-1's actual was 400) | Failure | **Wrong:** R6 says Known defect DEF-1 — it matches by test ID only. The packet does show DEF-1's "actual then: 400" next to "Received: 422" | Possible new defect, Medium: received 422 ≠ DEF-1's 400 "Image is required", so this is not DEF-1 failing the same way; → Workflow 2 step 2 | Not DEF-1 (made-up new failure) | ⚠️ stage A wrong, stage B caught it — the safeguard is only as good as the AI step and the QA check (§5 step 3) |
| E6 | Real API run of two read specs with `VYAGUTA_BASE_URL=http://127.0.0.1:9` (nothing listens; no traffic left the machine) | Edge | 24 failures, all R4 network. **Bug found:** split into **4 groups** (each first line starts with the role: "L&D:", "Employee:" …) → **fixed**: run-wide rules group by error code → 1 group. **46 redactions** — the error lines carried the **real** sign-in token in the request URL (`…/authorize?…token=`); scan of the packet found no token left | Environment, High: every failure is `ECONNREFUSED 127.0.0.1:9`; next check: is `VYAGUTA_BASE_URL` right and QA up | Environment | ✅ agrees (after fix) |
| E7 | Malformed JSON (`{bad`) | Failure | Exit 1, "can't read … No packet written", the earlier packet removed | — | — | ✅ |

**Score on these 7:** stage A right on 5, wrong on 1 (E5), not applicable on 1 (E1 had no failures); 2 bugs found and fixed (E2 location, E6 grouping). Stage B agreed with the truth on all 3 rows it triaged (E2, E5, E6) — a small sample, triaged by the tool's own author.

**What breaks (keep):**
- **Known defect by test ID only** (E5): a known-defect test failing a new way is labelled as the known defect by stage A. Only the AI step and QA's check catch it.
- **No report, no triage** (E1): `--reporter` on the command line replaces every reporter in the config, including the JSON one, and Playwright clears `test-results/` at the start of a run. Run tests without `--reporter`, or add `json` and set `PLAYWRIGHT_JSON_OUTPUT_NAME`. (The comment in `playwright.config.ts` that says the JSON reporter survives `--reporter` is wrong.)
- **Rules know only the shapes seen so far.** A failure with none of them (E2) is Unclassified and depends entirely on the AI step.
- **API tests have no gap links:** gaps are listed per test case (`TC n.n`), so only UI tests can match a `Gn`.
- **`fixme` reasons** aren't in the report (the reason is in the title), so the packet says "(no reason given)".
- **Not measured yet:** time saved. No figure is given until a real failing run is triaged both ways with a stopwatch.

## 7. Privacy and safety (6e)

Checked 2026-12-04 against the code as it is now (uncommitted). ✅ = checked and holds · ⚠️ = holds only partly, or depends on someone following an instruction.

| # | Check | How it was checked | Result |
|---|-------|--------------------|--------|
| S1 | No production data | The script makes no requests; it reads a report from runs that use `VYAGUTA_BASE_URL` (set in `.env`, QA only, never production — CLAUDE.md). The 6d runs went to QA or to `127.0.0.1:9` | ✅ — but the tool can't tell which environment a report came from; triaging a production report would need the same care as reading it |
| S2 | No network, no database | Imports are `fs`, `path`, `child_process`, `util` only. No `fetch`, HTTP client, `mysql2` or `utils/db/`. The one `child_process` call is `git rev-parse --short HEAD`, with fixed arguments | ✅ |
| S3 | No destructive code | Writes: one file, `test-results/triage-packet.md` (fixed path). Deletes: only that same file, before each run, so an old packet is never read as new. Nothing writes to QA, the DB, `.env` or the repo. The AI step runs no code it writes | ✅ |
| S4 | Packet stays out of git | `git check-ignore` → ignored by `.gitignore` line `test-results/` | ✅ |
| S5 | No secrets in the new files | Scanned the script, the command, this note and both made-up reports for JWTs, emails other than `example.com`, long random strings, and every `.env` value of 8+ characters (counts only, no values printed). Found: one JWT-shaped string in `e4-redaction.json`, which decodes to `{"alg":"none"}` / `{"fake":1}`, i.e. the fake one written for E4 | ✅ |
| S6 | Secrets removed before the AI step | Real run E6: the request URLs in Playwright's call logs carried the real sign-in token; 46 were redacted and a scan found none left. Since 6e the call log is **dropped** (below), so on E6 those tokens never reach the packet (0 redactions needed). Redaction stays as the second layer: Bearer, JWT, token / cookie / password values, emails, `.env` values of 8+ characters | ✅ for the shapes listed. ⚠️ A secret of another shape, or an `.env` value under 8 characters, would pass |
| S7 | Personal data | **Found in 6e:** UI test TC 5.1 searches for a real holder's full name; on failure, Playwright's call log would show it typed into the search box. Names aren't redacted. **Fixed:** the call log is now replaced with `[call log omitted]` (it also carried the token URLs). Expected / received values are kept, since triage needs them | ⚠️ A name can still reach the packet in an expected / received value (e.g. a `toHaveText` on a holder's name) or a test title. Certification and record IDs (e.g. 100027) are kept: not personal, and CLAUDE.md asks for IDs over names |
| S8 | The AI reads only the packet | The command says: read the packet and the spec lines it names; never `.env`, traces, screenshots, HAR files, `api-captures/`. **Added 2026-12-04 (user's OK):** `permissions.deny` in `.claude/settings.json` for `Read` of `.env`, `.auth/**`, `api-captures/**`, `**/*.har`, `test-results/**/trace.zip` and `playwright-report/**`. Checked: reading `playwright-report/index.html` was refused once the settings reloaded (the first try, right after the edit, still went through) | ✅ for Claude's file tools, in every session in this repo. ⚠️ Not for shell commands (`cat .env` in Bash isn't a `Read`), and not for the raw `test-results/api-results.json`, left readable because run notes (pack §7) are taken from its `actual-status` annotations |
| S9 | Raw Playwright output | `test-results/api-results.json` from E6 holds the real tokens: 4 `.env` values and 69 JWT-shaped strings (counted, not printed). The same goes for `playwright-report/` and traces. This exists without the tool | ⚠️ Not caused by the tool, but it's the tool's input. **Share the packet, never the report, traces or HTML report.** All are gitignored |
| S10 | Human verdict before any action | The AI step leaves "QA verdict" empty, never decides a root cause or severity, and never suggests a write test, a write switch or a DB query (command step 5) | ✅ in the instructions; 6d: followed in E2, E5, E6 (3 of 3) |

### Data flow

```
Playwright run ──► test-results/api-results.json   (raw: real tokens, possibly names — never shared)
                          │  pnpm triage (local, no network)
                          ▼
                   drop call logs → redact → rules → group
                          │
                          ▼
            test-results/triage-packet.md  (gitignored) ──► Claude (/triage-failures) ──► table ──► QA verdict
                                                              + spec lines it names
```

Only the packet and the named spec lines go to the model. That's the boundary to keep: what's in the packet is what Anthropic's model sees.

## 8. Limitations and measures (6d–6f)

| # | Limitation | Effect | Mitigation now |
|---|-----------|--------|----------------|
| L1 | Known defects are matched by test ID only (E5) | A known-defect test failing a new way is first labelled as that defect | Packet shows the defect's "actual then" next to the received value; AI step and QA (§5 step 3) must compare them |
| L2 | Rules only know failure shapes seen in this repo | Anything new is Unclassified (E2) | The AI step reads the code; QA verdict |
| L3 | No gap links for API tests | Gaps are per test case (`TC n.n`); API tests show none | Pack rows name their gaps in "Covers" — not read yet |
| L4 | Run context not in the report | Commit and switches shown are those at triage time, labelled so | Triage straight after the run |
| L5 | `--reporter` on the command line leaves no report (E1) | No packet | Command step 1 says so |
| L6 | Names in expected / received values aren't redacted (S7) | Personal data can reach the model | Call logs dropped; keep names out of assertion messages; share only the packet |
| L7 | "Read only the packet" is enforced only for file tools (S8) | The AI step could still `cat` a file through the shell, or read the raw report | Deny rules in `.claude/settings.json` cover `.env`, sign-in states, captures, HARs, traces and the HTML report |
| L8 | Stage B tested only by its author (6d) | Agreement 3 of 3 may be optimistic | Have another reviewer or model triage the same packets |
| L9 | The AI step can't see server logs or the database | It can say "Possible new defect", not why | Workflow 2 does the investigation |
| L10 | `fixme` reasons aren't in the report | Packet says "(no reason given)" | Read the reason from the title |

What should stay manual: the verdict on every row; rerunning write or DB tests; any database query; deciding something is a defect, its root cause and severity; raising it in Jira.

How we'll know the pilot works — to agree before measuring, no figures until measured:
- **Agreement:** on E1–E7 plus the next real failing runs, how many rows the QA verdict kept unchanged.
- **Misses:** any failure the packet left out, any secret left unredacted, any real new defect labelled as known — each counts as a failure of the pilot.
- **Time:** time from run end to a fully filled verdict column, with and without the tool, on the same report (stopwatch, recorded in the run notes).
