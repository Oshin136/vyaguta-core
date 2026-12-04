# QA Prompt Library

**In short:** copy-and-fill prompts, in eight sections, for the QA tasks we hand to AI most often. Each one says what to give AI, what to check in its answer, and where the result goes. **AI drafts, QA decides:** no prompt here produces a finished deliverable on its own.

**Use it for:** any Vyaguta ticket, or any project with the same kind of work.
**Related:** the workflows in `workflows/` use these tasks inside a full process, with step-specific versions of some of these prompts. Use a workflow when you're doing the whole job; use this library when you need one task done.

> **Where each prompt comes from:**
> - **1, 2b, 5, 6, 7:** the prompts in Workflows 1–3, extended so they work on their own.
> - **2a:** how the Certifications API test pack was built (`api-test-packs/VGU-13148-certifications-api-test-pack.md`).
> - **3:** the DEF-3 report (`defects/VGU-13152-issuer-name-emoji-truncated-defect.md`) and `.claude/rules/defects.md`.
> - **8:** the Certifications testing summary (`reports/VGU-13148-certifications-testing-summary.md`) and `.claude/rules/reports.md`.
> - **4:** no worked example in this repo. It is built from the evidence rules in Workflow 2, step 2, only.
>
> None of the prompts has been run exactly as written here yet; each section's **Status** line says so.

---

## The prompts at a glance

| # | Prompt | Use when | You give it | You get | Workflow step |
|---|--------|----------|-------------|---------|---------------|
| 1 | [Requirement review](#1-requirement-review) | A new story or AC to test | Ticket, AC, linked tickets, Figma notes | AC restated with sources, implied behaviour, contradictions, open questions | W1 steps 2–3 |
| 2 | [API testing](#2-api-testing) | 2a: endpoints to test · 2b: red tests after a run | 2a: AC, real captures, test cases · 2b: failures with response bodies, specs, pack rows | 2a: API test rows · 2b: a verdict and check per failure | W3 step 1 (input), step 5 |
| 3 | [Bug report improvement](#3-bug-report-improvement) | A rough bug note or weak Jira bug | The note + whatever evidence exists | Report in the `defects/` format, plus questions for what's missing | W2 step 6 |
| 4 | [Log analysis](#4-log-analysis) | A console, test, CI or HAR log to read | The log excerpt, the failure line | Timeline, first real error, contradictions, what the log can't show | W2 step 2 |
| 5 | [Root cause analysis](#5-root-cause-analysis) | A failure with an evidence pack | Failure line, evidence `EV1` …, later the check results | 5a hypotheses with checks · 5b RCA draft | W2 steps 3, 5 |
| 6 | [Test-data generation](#6-test-data-generation) | A ticket with inputs | Approved test cases, gaps, the matrix template | Test-data matrix rows with TC Refs | W1 step 8 |
| 7 | [Code review](#7-code-review) | AI- or human-written test code to review | Specs, helpers, pack rows, captures | Ranked findings, no rewrites | W3 step 3 |
| 8 | [Test summary](#8-test-summary) | A testing update or handover | Run results, defects, pack, open gaps | Summary in the `reports/` format, every claim sourced | — |

W1 = `workflows/requirement-to-test-workflow.md` · W2 = `workflows/defect-investigation-workflow.md` · W3 = `workflows/test-automation-workflow.md`

---

## How to use a prompt

1. **Get the input ready first.** The "Give it" list in each section is the part that matters most: AI only knows what you give it. Paste real text (AC, captures, logs), not your summary of it.
2. **Remove secrets and personal data** before pasting: tokens, cookies, passwords, `.env` values, people's names and emails. Use record IDs and role names instead.
3. **Copy the prompt**, replace every `{…}`, and paste your input under it.
4. **Check the answer** against the "Check" list. Fix or delete anything that fails. Don't save AI's raw answer.
5. **Save the checked result** where "Goes to" says.

**Inside this repo with Claude Code**, `CLAUDE.md` always loads, so the prompts don't repeat its rules (roles, file names, Database Rules). A `.claude/rules/` file loads **only when Claude works in its folder** (e.g. `defects.md` in `defects/`), so a prompt run from chat first names the rule file it needs, or spells the rules out (prompt 3 does). **Anywhere else** (Claude.ai, another tool), put the context block below in front of the prompt.

<details>
<summary>Context block — only when the project rules aren't loaded</summary>

```
Context: I'm a QA engineer on Vyaguta HRIS (LF Technology), testing the
{module} module. Roles: Super Admin (full access), L&D (L&D module only),
Employee (no access to L&D features unless the AC says so). Every feature needs
a positive access test for allowed roles and negative tests for other roles via
UI, direct URL and API. Only test what the AC states: no assumed edit, delete,
export, sorting, pagination or notifications. Where the AC is silent, log an
open question (G1, G2 …) instead of guessing. The QA database is shared and
read-only for us: any database check is written as a SELECT with ? placeholders,
marked "not run", and run only after I OK it.
```
</details>

### Lines every prompt already has

Each prompt ends with a few of these. If you write your own prompt, add the ones that fit:

- *Use only the input below. Don't invent features, fields, endpoints, values or figures.* — stops hallucination.
- *Quote or cite the source for each item.* — makes the answer checkable.
- *If you're unsure, say so. Where the input doesn't say, write "not stated".* — makes gaps visible instead of filled in.
- *Don't suggest fixes / don't rewrite the code.* — keeps AI on the task you're checking.
- *List your assumptions at the end.* — shows what still needs confirming.
- *If a check needs the database, write it as a read-only SELECT with `?` placeholders and mark it "not run — needs QA's OK".* — any prompt that asks AI for a check (2b, 5a). Nothing is run against the QA database without your OK (Database Rules in `CLAUDE.md`).

---

## 1. Requirement review

**Use when:** a story, bug fix or AC arrives and you're about to write test cases.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** ticket key and summary, the full AC, linked ticket keys and what they cover, Figma notes or screenshots. Read the ticket yourself first and write 5–10 lines of your own notes: they're what you check AI against (W1 step 1).

```
Review the acceptance criteria of Jira ticket {VGU-n} below.

1. STATED — restate each AC line in one sentence and quote the AC line it comes from.
2. IMPLIED — behaviour the AC implies but doesn't state. Mark each "implied".
3. CONTRADICTIONS — anything that conflicts between the AC, Figma and linked tickets.
4. OPEN QUESTIONS — every testable point the AC doesn't answer: limits and
   boundaries, error message text, validation timing (on blur / on submit),
   fallbacks for optional fields, duplicates and case-sensitivity, role access
   (including roles not named), what words like "immediately" or "available"
   mean, and effects on other modules or tickets. One question per row, with the
   behaviour it blocks (e.g. "name length boundary").

Don't add features the AC doesn't mention. Don't answer the open questions
yourself. If you're unsure whether something is stated, put it under IMPLIED.

TICKET: ...
AC: ...
LINKED TICKETS: ...
FIGMA NOTES: ...
```

**Check:**
- Every STATED line quotes an AC line that really says it. Anything AI can't quote moves to IMPLIED or OPEN QUESTIONS.
- Compare OPEN QUESTIONS with your own notes. AI often misses roles the AC doesn't name, effects on other tickets, error states and case-sensitivity.
- No question is already answered in the AC.

**Goes to:** the **AC Review** and **Open Questions / Gaps** (`G1` …) sections of `test-cases/VGU-{ticket}-{feature-name}.md`. Post the open gaps on the Jira ticket (W1 step 3).
**Next:** risks and scenarios — W1 steps 4–5 have their prompts.

---

## 2. API testing

Two prompts: 2a designs the tests, 2b reads the failures after a run. Writing the test code is W3 step 2, and reviewing it is section 7.

### 2a. API test design

**Use when:** a feature's endpoints need API tests, after its test cases are approved.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the AC and approved test cases, the test-data matrix rows for the inputs, and **real captures** of each endpoint (method, URL, request body, response status and body, from DevTools or a HAR file, secrets removed). Without captures, AI invents fields and status codes.

```
Design API tests for {feature} ({VGU-n}) from the input below.

For each endpoint in the captures, write test rows:
ID | Category | Source | Session (role) | Request | Expected status | Expected body / side effect | Waiting on

- Categories to consider: positive, negative, boundary, auth (no session / bad
  token / expired session — three different tests), role, duplicate,
  idempotency, concurrency, schema, response time, security (XSS, injection,
  MIME bypass), data integrity. Skip a category only if it can't apply, and say why.
- Roles: each role the AC allows gets a positive test; each other role gets a
  negative test that checks the status AND that no data leaked in the body.
  A role the AC doesn't name gets no expected result: put its question (Gn) in
  "Waiting on".
- Only test features the AC states. Pagination, sorting, filtering, export,
  edit and delete are tested only if the AC mentions them. If a capture shows
  one the AC doesn't (e.g. a page parameter), list it as an observation and a
  question — don't write tests that assume it.
- Source = the test case, matrix row or AC line the test comes from, written
  with its ticket: "VGU-13152 TD-15", "VGU-13152 TC 3.5"; ranges as
  "VGU-13152 TD-12 – TD-14" (en dash, spaces).
- Every write test also checks the side effect: read the record back and compare
  every field sent.
- Every rejection checks that no record was created.
- Use only endpoints, fields and status codes that appear in the captures. If a
  status code isn't in a capture (e.g. 403, 409), write it as an assumption in
  "Waiting on" — don't state it as fact.
- Where the expected result depends on an open question, put its ID in
  "Waiting on" (G…, D…), don't guess.

Leave the ID column as "new" — QA assigns the IDs.

After the table, list: (1) every assumption, (2) observations: behaviour the
captures show that the AC doesn't state, (3) endpoints or behaviour you
couldn't test from these captures, (4) questions for the dev team.

AC + TEST CASES: ...
MATRIX ROWS: ...
CAPTURES: ...
```

**Check:**
- Every endpoint, field and status code in a row appears in a capture, or is marked as an assumption.
- Each allowed role has a positive test; each other role has a negative test that checks the status and that no data leaked (`CLAUDE.md`). Roles whose access the AC doesn't settle (e.g. PMT) stay *waiting on* their gap, never confirmed.
- No row tests a feature the AC doesn't have (edit, delete, export, pagination, sorting …), even if a capture shows it.
- Every Source names a real test case or matrix row, in the format above.
- Write tests read the record back; a `201` alone proves nothing (DEF-3 was found only by reading back).

**Goes to:** `api-test-packs/VGU-{ticket}-{feature-name}-api-test-pack.md`, a new pack starts from `templates/api-test-pack-template.md` (keep its section numbers). QA assigns the IDs (`.claude/rules/ids.md`): tests take the next free `API-nn` and new endpoints the next free `E` ID (both unique across all packs); assumptions become `A1` …, observations `N1` …, and open questions stay as `G` / `D` IDs. Then run `pnpm trace`: it fails if a matrix row named in Source doesn't exist or an `API-nn` is defined twice. It doesn't check test-case references (`TC n.n`): check those yourself.
**Next:** automate the rows — W3 step 2 has the prompt.

### 2b. API run failures

**Use when:** an API test run (`pnpm test:api`, `pnpm test:db`) has red tests and you need a verdict for each one before changing anything.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** for each failed test: its ID, the error with expected vs received, the full response **body** (not only the status), and the spec code. Also give the pack row it automates, which roles had credentials and which switches were on (`API_WRITE`, `DB_CHECKS`, `SEED_S` — the names, never token values), and the previous run's result for the same test if it passed before. Optionally, the spec code of passing tests on the same endpoint, for the "passed but suspect" check. Secrets and personal data removed.

```
These API tests failed in run {n} ({date}, roles: {roles}, switches: {switches}).
For each failed test, using only the output, response bodies, spec code and
pack rows below:

1. WHERE IT FAILED — setup (sign-in, test data, a precondition request) or the
   test's own assertion? Quote the line.
2. VERDICT — the most likely of:
   - test problem: expected value doesn't match the pack row, wrong setup, wrong
     assumption about the environment
   - masked by another defect: setup fails because of a known bug, so the test
     never reaches its own check
   - environment: firewall, outage, expired credentials, data changed by someone else
   - product defect: the product breaks the AC and the test matches its pack row
   - requirement gap: the pack's expected result rests on something the AC
     doesn't state
   - flaky: only if the input shows it passing and failing on the same code
   Quote the evidence for it, and say what evidence would point to a different verdict.
3. CHECK — the one check that would confirm the verdict (e.g. send the same
   request directly, read the record back, rerun a read-only test with
   --repeat-each=3, compare with the pack row's source). If the check needs the
   database, write it as a read-only SELECT with ? placeholders and mark it
   "not run — needs QA's OK". Never suggest rerunning a write or DB test as
   a check.
4. GROUPS — tests that fail at the same step for what looks like the same reason.

Then:
- STATUS ≠ BODY — any response where the status and body disagree (a 200 with
  an error inside, a 201 whose body doesn't match what was sent).
- PASSED BUT SUSPECT — only if PASSING SPECS are given below: any passing test
  that checks only the status and never reads the stored record back. If no
  passing specs are given, write "not checked".

Don't change any code, don't loosen any assertion, don't suggest changing an
expected value to what the app returned. Don't call anything a defect without
quoting the pack row and the response that disagree.

RUN: ...
FAILURES: <ID, error, expected vs received, response body>
SPECS: ...
PACK ROWS: ...
PREVIOUS RESULT: ...
PASSING SPECS (optional): ...
```

**Check:**
- Run each suggested check yourself before accepting a verdict. **The first question is always: is the test wrong, or the product?**
- Rerun read-only tests to rule out flakiness (`pnpm test:api -g "<ID>" --repeat-each=3`). Rerun write tests only within an approved write run: each rerun leaves another record on QA. DB tests count as write tests: each run creates records through the API first (W2 step 1).
- A "product defect" verdict needs the pack row's **source** (AC, test case) to back the expected result, not just the pack row itself. If the pack is wrong, fix the pack first.
- Never make a run green by loosening an assertion, copying the received value into the expected one, or adding retries or an unexplained `test.skip`.

**Goes to:** a verdict and reason for every failure in the run note, the feature's API test pack, §7 *Run results*. Product defects go to W2 (and keep their test red with the `DEF-n`); test fixes go back through section 7; gaps are logged as `Gn` (W1 step 3). Based on W3 step 5 and the Certifications API runs 2–5 (VGU-13148 §7), where failures turned out to be test problems (API-11), the firewall (API-13, API-58), a masking defect (API-34, API-35) and real defects (API-27, API-40).

---

## 3. Bug report improvement

**Use when:** you have a rough bug — a one-line note, a chat message, or a Jira bug a developer can't reproduce — and need a report someone can act on.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the rough report as written, and every piece of evidence you have (steps, request/response, screenshot description, run number, record IDs). Not your memory of it.

```
Rewrite this bug into a defect report with these fields, in this order:
- Title: [feature][layer, if known] what happens, where
- ID: DEF-n if one is given below, otherwise "not assigned"
- Ticket · Endpoints · Environment · Date found: as recorded below
- Status: Open / Needs info / Fixed / Closed, and whether it's in Jira
- Severity (proposed): High / Medium / Low, with a one-line reason from the
  confirmed impact. Mark it "proposed — QA sets severity"
- Preconditions: role, data and setup needed
- Steps to reproduce: numbered, exact values (request body, field values)
- Expected result: with its source
- Actual result: what was observed, with record IDs
- Evidence: numbered EV1, EV2 …, where each piece is, plus a "Not captured" line
- Impact: confirmed / likely, not tested / not checked
- Probable layer: per layer (UI, API, database, configuration), its finding and
  the basis for it. The exact mechanism stays "not confirmed" unless a test showed it
- Retest: how to check the fix, including related areas not checked yet

Rules:
- Use only the rough report and evidence below. Where a field has no evidence,
  write "Not captured" or "Not checked" — don't fill it in.
- Expected result must name its source (AC line, test case, open question). If
  nothing decides it, say so and list the acceptable outcomes.
- Don't state a cause as confirmed. The layer is "probable" unless the evidence
  shows it.
- No personal data: use record IDs and role names.

Then list QUESTIONS FOR THE REPORTER: what's missing that a developer would
need (exact values, environment, role, time, response body), most important first.

ROUGH REPORT: ...
EVIDENCE: ...
```

**Check:**
- Every value in the steps is exact and comes from the evidence, not made up to look complete ("enter a long name" → the actual name sent).
- Nothing is labelled confirmed that the evidence doesn't show.
- **QA sets the severity** (W2: "Always QA's call, never AI's"). Use AI's proposal only as a starting point, against the impact scale (W1 step 4b): High = data lost or wrong, wrong access, security, blocks other work.
- Every field from `.claude/rules/defects.md` is there, even if it says "Not captured".
- Ask the reporter the questions *before* filing; an honest "Not captured" beats a guessed value.

**Goes to:** `defects/VGU-{ticket}-{short-description}-defect.md` (fields: `.claude/rules/defects.md`), with the next free `DEF-n` once confirmed, and a row in the API test pack's Defects list that links to the report (`.claude/rules/ids.md`). Not confirmed yet? Investigate first (W2). In Claude Code, `.claude/rules/defects.md` loads only when Claude works in `defects/`, so the field list is spelled out in the prompt.

---

## 4. Log analysis

**Use when:** you have a console log, Playwright output, CI log, server log or HAR file and need to know what actually happened.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the log excerpt with timestamps (enough before the failure to see the lead-up), the one-line failure statement, and where the log came from (which tool printed it). Remove tokens, cookies and personal data first.

```
Read this log. It's from {source: browser console / Playwright output / CI /
server / HAR}, for this failure: {one-line failure statement}.

1. TIMELINE — the key events in order, with their timestamps. Quote each line.
2. FIRST REAL ERROR — the earliest error or warning that is linked to the
   failure (same request ID, same test step, or a clear cause-and-effect in the
   timestamps), and what links it. If nothing earlier is linked, say "the
   reported error is the first one" — don't promote an unrelated warning.
3. CONTRADICTIONS — anything that doesn't add up: timings that don't match
   (e.g. a "30 s timeout" after 6 s), counts, duplicates, a status code that
   disagrees with the body (200 with an error inside), lines out of order.
4. CLAIMS, NOT EVIDENCE — lines that read like a conclusion rather than tool
   output (e.g. "Note: data was reset by another worker"). Say which tool, if
   any, would print such a line.
5. NOISE — errors that happened but come after the failure or are unrelated,
   with the timestamp that shows it.
6. WHAT THE LOG CAN'T SHOW — which other evidence (API body, DB record, diff,
   screenshot) would be needed to go further.

Don't name a root cause and don't suggest fixes. Quote lines exactly; don't
paraphrase them.

LOG: ...
```

**Check:**
- Every quoted line is really in the log (search for it).
- Lines under CLAIMS are treated as claims in the rest of your investigation until a tool or check shows them.
- Timestamps support the order AI gives; "first real error" really is first, **and** is linked to the failure by request ID, test step or timing, not just earlier in the log.

**Goes to:** the evidence pack of the investigation (an `EV` item with source and time) and its known unknowns — W2 step 2. Don't save AI's reading as evidence: the log is the evidence.

---

## 5. Root cause analysis

Two prompts, used before and after QA's checks. **Between them, QA runs the checks** — AI never decides which hypothesis is right (W2 step 4).

**Status:** 5a and 5b not yet run as written. Update this line the first time they are used on a real task.

### 5a. Hypotheses — before validation

**Give it:** the failure line and the evidence pack (`EV1` …), including known unknowns.

```
I'm investigating a failure. Below are the failure statement and an evidence pack.

1. CONTRADICTIONS — before anything else, list anything that doesn't add up
   (timings, counts, line numbers, duplicate results, log lines that aren't real
   tool output). Treat such lines as claims, not evidence.
2. HYPOTHESES — every plausible root cause, ranked by evidence, numbered H1,
   H2 … Cover every layer (UI, API, database, configuration, the test / test
   data): at least one hypothesis per layer, or one line saying why that layer
   can't be involved. For each hypothesis:
   a. one sentence
   b. layer: UI, API, database, configuration, or the test / test data
   c. supporting evidence (quote it, cite [EV#])
   d. contradicting evidence (quote it, cite [EV#])
   e. confidence: High / Medium / Low
   f. symptom or cause?
   g. the single most targeted check to confirm or rule it out. If the check
      needs the database, write it as a read-only SELECT with ? placeholders
      and mark it "not run — needs QA's OK".
3. PIVOTAL CLUE — the most telling piece of evidence, and why.
4. WHAT YOU CAN'T TELL — which missing evidence would change your ranking.

Don't suggest fixes. Don't invent details that aren't in the evidence.

FAILURE: ...
[EV1] ... [EV2] ...
KNOWN UNKNOWNS: ...
```

**Check:** every hypothesis has an `H` number, cites evidence for *and* against, and has one concrete check; every layer is covered or excluded with a reason; no DB check is run without your OK (Database Rules in `CLAUDE.md`). Trust AI's *checks* more than its *confidence*: the real cause is sometimes ranked Low.

### 5b. RCA draft — after validation

**Give it:** the hypothesis table with QA's verdict and the check behind each (root cause / probable cause, not confirmed / separate bug / ruled out / noise).

```
From the validated findings below, draft the root cause section.
- For each layer: the finding and its basis (the check, [EV#]).
- Mark the mechanism "confirmed" only if the findings say it passed all four
  points of the root-cause test: (1) "why" was asked until it couldn't be —
  the cause, not just where it broke; (2) it fits all the evidence; (3) it can
  be reproduced on demand; (4) the cause happens before the effect. Otherwise
  write "not confirmed", with the check that would confirm it.
- Draw the chain of events: cause → mechanism → visible failure → trace left
  behind. List noise separately.
- List each ruled-out hypothesis with the check that ruled it out.
- Split impact into confirmed / likely, not tested / not checked.
- Test gap: which tests passed while the bug existed, and why they missed it.
Don't add any cause, impact or figure that isn't in the findings.

FINDINGS: ...
```

**Check:** nothing claims more than the checks showed — overstating the root cause is the most common mistake here. A "probable cause, not confirmed" with its evidence is an honest answer (DEF-3's exact mechanism is still *not confirmed*).

**Goes to:** the defect report's Probable layer, Impact, Ruled out and Test gap fields (`defects/`, W2 steps 5–6).

---

## 6. Test-data generation

**Use when:** a ticket has inputs (form fields, uploads, search / filter, API request bodies) and its test cases are approved (`CLAUDE.md` rule 9).
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the approved test-case file (scenarios and Open Questions / Gaps), `templates/test-data-matrix-template.md`, and a reference matrix for similar inputs (`test-data/VGU-13152-test-data-matrix.md` for forms and uploads, `test-data/VGU-13149-test-data-matrix.md` for search, filters and dates).

```
Build the test-data matrix for {VGU-n} from the approved test cases below,
using the template below.

- For every input: valid, invalid and exact boundary values (min-1, min, min+1,
  max-1, max, max+1, where a limit exists).
- Every text field: empty and whitespace-only (if required), an exact duplicate
  and a duplicate in different case, special characters, Unicode with accents,
  a 4-byte emoji (e.g. 🎓), an XSS string, and the longest allowed value.
- Files: exact size boundary (e.g. exactly 2 MB and 2 MB + 1 byte), wrong
  format, renamed file (MIME bypass). Where a unit has two plausible meanings
  (2 MB = 2,000,000 or 2,097,152 bytes), add a value that tells them apart and
  a D question.
- No invented accounts, emails or credentials: rows say what must exist
  (e.g. "an L&D user"), not who.
- Every row has a TC Ref to the test case it serves; every test case with an
  input has at least one row; every G or D question has a row that tests it.
- Never invent a limit. Where the AC doesn't give one, use a working assumption
  that cites the gap (Gn) or a new data question (Dn).
- Dates: use formulas relative to today (D0 + 30), not fixed dates, and define
  each variable once.
- Give exact values (the actual string or byte size), not descriptions like
  "a long name".

At the end, list every input type this ticket has that the reference matrix
doesn't, and how you covered it.

TEST CASES + GAPS: ...
TEMPLATE: ...
REFERENCE MATRIX: ...
```

**Check:**
- No limit appears that isn't in the AC or cited to a `G` / `D` ID.
- Boundary values are exact: count the characters or bytes of at least the limit rows.
- Every TC Ref points to a test case that exists, and every `G` / `D` question has a row.
- Every text field has the Unicode / emoji row: that's the input that found DEF-3.
- No personal data and no invented accounts, emails or credentials (template rule): rows name a role or a seed ID (`U1`), not a person.

**Goes to:** `test-data/VGU-{ticket}-test-data-matrix.md` (`TD-01` …, rules: `.claude/rules/test-data.md`). Run `pnpm trace`.

---

## 7. Code review

**Use when:** test code needs a review, especially an AI draft. Do **your own review first**, then use this as a second opinion. Give AI the checklist, not your conclusions, so it isn't anchored on them.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the specs **and** the `support/` helpers they use, the rows they automate (API test pack rows for API / DB tests, test cases and matrix rows for UI tests), the captures (API) or the real locators from the running page (UI), the AI draft's **assumptions list** if the code is an AI draft, and the rule file for the test type (`.claude/rules/api-tests.md` or `.claude/rules/ui-tests.md`). Name the rule file in the prompt: rule files load only when Claude works in their folder. For UI tests also give the page objects they use and check them against the rule 7 shape.

```
Review these {API / DB / UI} tests and the helpers they use against the
checklist below and the rules in {.claude/rules/api-tests.md or
.claude/rules/ui-tests.md}. Report findings only — don't rewrite the code.

For each test:
1. MATCHES ITS ROW? Same input, expected result and side effect as its row.
   Nothing more, nothing less.
2. CAN IT FAIL? For each assertion: what wrong product behaviour would make it
   red? Flag any assertion that can't fail: toBeTruthy() / toBeDefined() on
   arrays, strings or URLs, "a || b" conditions, checks inside catch blocks,
   expected values read from the response or page under test.
3. CHECKS THE EFFECT? Writes read the record back; rejections check that nothing
   was created.
4. HONEST ABOUT DEFECTS? A test for a known defect asserts the correct result,
   stays red, and names its DEF-n in a comment. Never loosened to pass, never
   test.fail() without checking it reached its own assertion.
5. SAFE FOR SHARED QA? Writes skipped unless their switch is on (API_WRITE=1 for
   API and DB tests, UI_WRITE=1 for UI tests — planned), record names start with the test
   prefix ("API Test" / "UI Test"), no cleanup or DB writes, no fixed sleeps.
6. INDEPENDENT? Runs alone, in any order, on any data. No fixed counts, hard-coded
   record IDs, or reliance on another test's record.
7. READABLE? Reads like its row; requests, paths and shared steps live in
   support/, and no helper duplicates an existing one.
8. INVENTED? Any endpoint, field, status code or locator not in the rows,
   captures or real locators. Any item from the assumptions list that is still
   unconfirmed.
9. SECRETS? Tokens, cookies or personal data in code, titles or annotations.

Also review the helpers: a weak helper weakens every test that uses it.
Rank each finding must-fix / should-fix / nice-to-have, with the test ID, file
and line. Must-fix = can't fail, flaky, tests the wrong thing, unsafe for
shared QA, or rests on an unconfirmed assumption.

SPECS + HELPERS: ...
ROWS: ...
CAPTURES / LOCATORS: ...
ASSUMPTIONS LIST: ...
```

**Check:**
- Confirm each must-fix yourself before acting on it: break the test on purpose and see whether it goes red (W3 step 4).
- The checklist is W3 step 3's, plus "invented" and the rule file. If W3's checklist changes, change this one too.
- AI reviewing its own draft tends to approve it. A finding list with no must-fix on a fresh draft is a reason to look harder, not a pass.

**Goes to:** the review findings for the PR. Fix must-fix items; should-fix items left open go into the PR's *Known issues* (W3 step 6). Then `pnpm typecheck` and `pnpm trace`.

---

## 8. Test summary

**Use when:** you need a testing update, a handover, or a sign-off summary for a feature.
**Status:** not yet run as written. Update this line the first time it is used on a real task.
**Give it:** the run results (the feature's API test pack, §7 *Run results*, with run numbers and the code version or commit of each run), the defects list and reports, the coverage and open questions from the pack and test-case files, and records left on shared environments. Don't give AI figures from memory.

```
Write a testing summary for {feature} ({VGU-n}) as of {date}, from the input
below only.

Sections, in this order:
1. HEADLINE — three or four lines: what passed, what failed (and whether each
   failure is a defect or a test problem), and what wasn't tested.
2. STATUS TABLE — Area | Status | Source. Every row names its source (run
   number, test ID, file).
3. DEFECTS — ID, what, severity, where it's recorded, whether it's in Jira.
4. WHAT WAS TESTED, AND HOW — counts with sources.
5. NOT TESTED, AND WHY — roles, switches, tests that never ran.
6. OPEN QUESTIONS THAT BLOCK TESTS — most important first.
7. SIDE EFFECTS ON SHARED ENVIRONMENTS — e.g. records left on QA (IDs only).
8. NEXT STEPS — in priority order.
9. CLAIMS THIS SUMMARY DOES NOT MAKE — tempting conclusions the evidence
   doesn't support, each with the reason.

Rules:
- Every statement names its source (run number, test ID, file, capture) — not
  only the numbers. A statement with no source is left out or marked "not checked".
- Every number comes from the input; count, don't estimate. If a figure isn't
  in the input, write ⏳ and leave it for QA to fill in.
- Name the code version each result comes from. If the code changed after a
  run, say which results come from the earlier code.
- Label findings confirmed / likely, not tested / not checked.
- No combined pass rate across runs that covered different tests.
- If two sources disagree on a number, report both and say which one you used.
- No people's names or emails: role names and record IDs only.

RUN RESULTS: ...
DEFECTS: ...
COVERAGE + OPEN QUESTIONS: ...
RECORDS LEFT ON QA: ...
```

**Check:**
- Re-read every number and claim against its source. Summaries are where invented or rounded figures slip in.
- All nine sections are there, including open questions and side effects, even when one says "none".
- "Not tested" rows are present and honest: a summary with no gaps is suspect.
- The "does not make" section names the claim a reader is most likely to assume (e.g. "UI enforces the 2 MB limit" when only the API was tested).

**Goes to:** `reports/VGU-{ticket}-{feature-name}-testing-summary.md` (rules: `.claude/rules/reports.md`, `.claude/rules/evidence.md`). Example: `reports/VGU-13148-certifications-testing-summary.md`, but don't give it to AI as a model as it stands: it was written before these rules and has no "open questions that block tests" or "side effects on shared environments" section (blocking questions appear only under Not tested and Next steps, and the records left on QA aren't listed).

---

## Adding or changing a prompt

- **Keep the section shape:** Use when · Status · Give it · Prompt · Check · Goes to.
- **Earn it:** add a prompt only after using it on a real task, and note which one. A prompt nobody has run goes in with a **Status** line saying so; update the line the first time it's used on a real task.
- **When a prompt fails** (AI invents something, misses something), add the line that would have stopped it, and add the mistake to that section's Check list.
- **Keep the workflows in step:** if you change a prompt that also appears in a workflow (1, 2b, 5, 6, 7), change the workflow's copy too, or note why they differ.
- **Add a row** to the table at the top.
