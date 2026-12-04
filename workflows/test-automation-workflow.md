# Workflow 3 — Test Automation

**In short:** turn approved scenarios into automated tests that run, fail for the right reason, and get merged through a PR. **AI writes the first draft fast. QA makes sure it is right:** every assertion can fail, every expected result comes from the AC or a real capture, and every red test gets a verdict. Nothing is merged because it is green. It is merged because QA knows why it is green, and why any red test is red.

**Use it for:** API, DB or UI tests for scenarios that already passed Workflow 1 (approved test-case file, test-data matrix, API test pack rows — a new feature starts its pack from `templates/api-test-pack-template.md`, with rows drafted by prompt 2a in `prompts/prompt-library.md`).
**Not for:** deciding *what* to test (Workflow 1) or finding out *why* the product fails (Workflow 2).
**Ends with:** a merged PR that has specs named by test ID, a recorded run, an updated API test pack, and every failure explained.

> Built from the Certifications API automation in this repo (`tests/api-test/`, `tests/db-test/`, VGU-13148 §7, runs 1 – 8). This repo has no UI tests yet. The UI notes below are the same steps applied to a browser and have not been tried here.

---

## The 6 steps at a glance

| # | Step | Who | You end up with | Move on when |
|---|------|-----|-----------------|--------------|
| 1 | Pick the scenarios | QA | Automation list: IDs, level (API / DB / UI), role, writes or not | Every row has an approved source and a known expected result, or is marked `fixme` |
| 2 | AI draft | AI (QA gives the context) | Draft specs + helpers on a branch, with AI's assumptions list | Draft compiles; every assumption is confirmed or marked unconfirmed |
| 3 | Code review | QA | Reviewed specs, ranked findings | No must-fix finding open; `pnpm typecheck` and `pnpm trace` pass |
| 4 | Execution | QA | A run with a number in the feature's API test pack, §7 *Run results* | Recorded (level, code version, credentials, passed / failed / skipped); each new test went red when broken on purpose; read-only tests n/n on repeat |
| 5 | Debug failures | QA (AI helps read output) | A verdict for every failure | Each failure is a test fix, a defect, an environment issue or a gap |
| 6 | PR | QA (AI drafts the text) | A PR with coverage, evidence, known issues and AI use | Hygiene checklist passes; reviewed and merged. Defect tests stay red, with their `DEF-n` |

```
1 Pick ─► 2 AI draft ─► 3 Code review ─► 4 Run ─┬─ all pass, or red only for DEF-n ──────► 6 PR
▲                              ▲                 │
│                              │                 └─► 5 Debug ─┬─► product defect ─► Workflow 2 (test stays red)
│                              └──────── test fix ◄───────────┤
│                                                             ├─► env issue ─► rerun later
└──────────────── requirement gap: log Gn (Workflow 1) ◄──────┘
```

**Always QA's call, never AI's:** which scenarios get automated · the expected result · whether a test may write to QA · whether a failure is a defect or a test problem · when it is merged.

**Before sharing anything with AI:** remove tokens, cookies, passwords and `.env` values from HAR files, logs and responses. Use record IDs instead of names and emails. `CLAUDE.md` tells Claude Code not to read `.env` values into the conversation. Nothing enforces that, so don't paste them in either.

---

## Step by step

Most steps have the same parts: **Do** · **Check** · **Output** · **Done when**. Prompts are in the fold-outs. In Claude Code inside this repo, `CLAUDE.md` and the rules for `tests/api-test/`, `tests/db-test/`, code names and traceability (`.claude/rules/`) load automatically.

### 1. Pick the scenarios — QA

Not every approved scenario should be automated, and not at every level.

| Question | Why it matters | Example from this repo |
|----------|----------------|---------------|
| Is the scenario approved, with an ID? | Tests are named by ID. `pnpm trace` fails on an ID that no pack defines | All 71 API tests have an `API-nn` row in the pack |
| Is the expected result known? | A test with a guessed expected result proves nothing | API-33, API-70 are `fixme`: no AC gives the name limits (VGU-13152 G1, VGU-13149 D3) |
| Can the condition be created at all? | Some states can't be produced on demand | API-04 is `fixme`: there is no way to get an expired session yet |
| Which level? | Test business rules at the API, and only the UI-specific behaviour in the UI. Use the DB only when the API can't show what was stored | DB-01 checks the `certification_tags` links, which no API response shows, and adds a check that existing `tags` rows weren't changed or duplicated, beyond what E6 lists (VGU-13148 §8) |
| Does this ticket need a DB check? | Decide it on **every** ticket, so "no DB test" is a choice and not an oversight. **Yes** when the feature writes data (check what was stored, and what must not change), or when a value the page shows is computed from stored data by a rule the API response can't explain (statuses or counts derived from dates). **No** when it only reads and every value is visible in the API response. Write the decision, with the reason, in §8 of the pack either way | DB-01: a create stores tag links no response shows → yes. VGU-13150: holder statuses are derived from stored dates → yes, pending QA (§8 of its pack). A plain list with no derived values → "No DB checks needed" |
| Does it write to shared QA? | Records can't be deleted (no delete endpoint, and the DB is read-only) | Write specs only run with `API_WRITE=1`. Runs 4 – 7 left 29 `API Test …` records |
| Does it depend on fixed data? | Other people change shared QA data | Read tests check properties, not counts. Seed-S counts only run with `SEED_S=1` |
| Which roles? | `CLAUDE.md`: positive and negative access for every feature | One client per role in `ROLES` (`auth/auth.ts`) |

- **Output:** an automation list: ID · level · spec file (`<feature>.<action>.spec.ts`) · role(s) · writes yes/no · `fixme` reason if any.
- **Done when:** every row has an approved source. Anything blocked is `fixme` with the gap ID in its title.

### 2. AI draft — AI, QA gives the context

AI only knows what you give it. Most bad drafts come from missing context, not from a bad prompt.

**Give it:**
- The pack rows (ID, input, expected status, side effect) and the matrix rows they name. Not a summary.
- **Real captures** of each endpoint: request and response bodies from a HAR or DevTools, secrets removed. For UI: the real locators from the running page (Playwright codegen, or the accessibility tree), never guessed ones.
- The existing `support/` files, so AI reuses helpers instead of writing new ones.
- The rules: `.claude/rules/api-tests.md` and `code-names.md` (they load automatically in this repo). For UI tests: `.claude/rules/ui-tests.md`. For DB tests: `.claude/rules/db-tests.md`, `CLAUDE.md` Database Rules and the feature's `db-schema/` notes. The rule files are generic; this project's environment, sign-in, write switches and ID scheme are in `CLAUDE.md` § Test Environment.

- **Do:** ask for the draft on a feature branch (`git switch -c <branch>`). Commit the untouched draft first if you want git to show what review changed.
- **Check:** `pnpm typecheck` passes. Every endpoint, field, status code and locator in the draft can be found in a capture or the pack. Anything else is invented.
- **Output:** draft specs (+ any new helpers) on a branch, **and AI's assumptions list**: every assumption, every helper it added, every endpoint, field or locator it couldn't confirm, every row it couldn't automate.
- **Done when:** it compiles, the assumptions list exists, and every item on it is either confirmed from a capture or the pack, or still marked *unconfirmed* for review. A draft without an assumptions list goes back to AI.

<details>
<summary>Prompt</summary>

```
Automate these tests from the API test pack. Follow .claude/rules/api-tests.md,
.claude/rules/code-names.md and the Test Environment section of CLAUDE.md.

- One test per ID. The title starts with the ID, then what it proves.
- Use the existing helpers in utils/api/ (api.ts, assertions.ts, test-data.ts).
  Add a helper only if no existing one does the job, and put it in the file it belongs to.
- Expected results come only from the rows below. If a row says "per Gn" or the
  expected result is unknown, don't guess: if the row says to record or confirm the
  status, record it with recordStatus and don't assert it; otherwise write test.fixme
  with the gap ID in the title.
- Every write test checks the side effect (read the record back), not only the status.
- Expected values come from the rows below, never from the response or page under test.
- Never toBeTruthy() / toBeDefined() on arrays, strings, lengths, URLs or bodies:
  assert the exact value, count or status.
- No fixed sleeps (waitForTimeout / setTimeout); use auto-retrying expect.
- Tests that write to QA are skipped unless API_WRITE=1. Names start with TEST_NAME_PREFIX.
- Only use endpoints, fields and status codes that appear in the captures below.
  If you need one that isn't there, stop and ask.
- Don't read .env and don't put tokens in code.

For UI tests, instead: follow .claude/rules/ui-tests.md. Rows come from the test cases
and the test-data matrix; titles start with the test-case reference (VGU-{ticket} TC n.n).
Use only locators from LOCATORS below, all in page objects, written in the shape of
ui-tests.md rule 7: locators assigned in the constructor, shared parts (menu) as their
own composed class, actions as verbs, reads as get…, no assertions inside. Tests that save a record are
skipped unless UI_WRITE=1 and named "UI Test ..."; tests that fake the network with
page.route go in their own describe block without that skip. Read every create back
through the API.

For DB tests, instead: follow .claude/rules/db-tests.md and the Database Rules in
CLAUDE.md. Rows are the DB-nn rows in §8 of the pack; the spec goes in tests/db-test/ and
reuses the API calls from utils/api/. Every query is a named function in
utils/db/db-queries.ts that goes through select(), with ? placeholders —
never SQL in the spec, never a write. Use only tables and columns from SCHEMA below.
Each describe block skips unless API_WRITE=1 and DB_CHECKS=1. Show every new query
before it is run; don't run it.

After the code, list: (1) every assumption you made, (2) every helper you added,
(3) any row you couldn't automate and why.

ROWS: ...
CAPTURES: ...
LOCATORS (UI only, from codegen or the accessibility tree): ...
SCHEMA (DB only, from the feature's db-schema/ notes): ...
```
</details>

**Common AI mistakes, and what to look for:**
- **Invented API details.** A field, endpoint or status code that "should" be there (here: 409 for duplicates was assumed before run 5 showed 400).
- **Assertions that can't fail.** `expect(res.ok() || res.status() === 400)`, `toBeDefined()` on a field that always exists, `toBeTruthy()` on an array, string or URL (an empty array and any URL are truthy), checks inside a `catch`.
- **Copying the app's answer.** The expected value is taken from the response or page it is checking, so wrong data still passes.
- **Status only.** A `201` is checked, but nothing is read back (DEF-3 was only found by reading the record back).
- **New helpers for old jobs.** A second `createIssuer` in a spec file.
- **Hard waits and fixed data.** `waitForTimeout`, fixed counts, record IDs that only exist on one person's QA.

### 3. Code review — QA

Read every test the way a reviewer would read a test case: *what does this prove, and could it be wrong?* The rules with ❌ / ✅ examples are in `.claude/rules/api-tests.md` (API) and `.claude/rules/ui-tests.md` (UI); the checklist below is the short form.

**Review checklist (per test):**

| Check | How |
|-------|-----|
| **Matches its row** | Input, expected status and side effect are the same as in the pack. Nothing more, nothing less |
| **Can fail** | Read each assertion and ask: what wrong answer would make this red? If none, it's a must-fix. Every new test is then broken on purpose in step 4; a new or changed helper in `support/` is broken on purpose here, before it's used |
| **Checks the effect** | Writes read the record back. Rejections check that no record was created (`expect…Rejected` helpers) |
| **Honest about defects** | A test for a known defect asserts the *correct* result and stays red, with a comment naming `DEF-n`. It is never loosened to pass. (API-27 names DEF-1, API-40c names DEF-2) |
| **Safe for shared QA** | Writes behind their switch, named with the test prefix, no cleanup or DB writes (`CLAUDE.md` Test Environment and Database Rules) |
| **Access done fully** | Status and no leaked data; no session, bad token and wrong role tested separately; other users' records where records are owned (API rules 8, 18, 19) |
| **No green-making tricks** | No `retries`, `force`, `networkidle`, `expect.soft` on the main check, swallowed errors, or `fixme` / `test.fail()` on a known defect; UI tests fail on uncaught page errors (API rule 20, UI rules 19–20) |
| **Independent** | Runs alone (`-g "<ID>"`), in any order, on any data. No test needs another test's record unless it makes it itself |
| **Readable** | It reads like its pack row. Shared steps are in `support/`. Names follow `code-names.md` |
| **No secrets** | No tokens, cookies or personal data in code, titles or annotations |

Review `support/` changes too, not only the specs: a weak helper (`expect…Rejected`, an assertion in `assertions.ts`) weakens every test that uses it.

**Rank each finding:**

| Rank | Meaning | Examples |
|------|---------|----------|
| **Must-fix** | The test can't fail, will be flaky, tests the wrong thing, or is unsafe for shared QA | Always-true assertion; expected value read from the response; write not gated by `API_WRITE`; an item from AI's assumptions list still unconfirmed |
| **Should-fix** | Works, but fragile or hard to maintain | Duplicate helper; hard-coded record ID; unclear failure message |
| **Nice-to-have** | Style | Naming, comments |

- **Then run the gates:** `pnpm typecheck` and `pnpm trace` (the trace hook also runs after every Claude edit, and the pre-commit hook runs it again).
- **Output:** reviewed specs and the ranked findings (or the diff between the AI draft and the reviewed version).
- **Done when:** no must-fix finding is open, every test passes the checklist once more after the fixes, and both gates pass. Should-fix findings that are left go into the PR's *Known issues*.

<details>
<summary>Prompt (second opinion, after your own review: give AI the checklist, not your conclusions)</summary>

```
Review these specs and the support/ helpers they use against the checklist below.
For each test: can any assertion pass when the product is wrong? Does it check the
side effect, not only the status? Does it depend on order, fixed data or another
test? Is anything in it not backed by the pack rows or captures below? Rank each
finding must-fix / should-fix / nice-to-have, with the test ID and the line.
Report findings only. Don't rewrite the code.

CHECKLIST: <the review checklist from step 3>
SPECS + HELPERS: ...   PACK ROWS + CAPTURES: ...
```
</details>

### 4. Execution — QA

Run from the safest set to the riskiest, and record every run.

| Order | Command | Why first |
|-------|---------|-----------|
| 1 | `pnpm test:api:list` (and `pnpm test:db:list` for DB tests) | Shows what will run and what is skipped, without sending anything |
| 2 | `pnpm test:api -g "<ID>"` for each new test | One test at a time is easier to debug |
| 3 | `pnpm test:api` (read-only) | Whole suite, nothing written. Roles without credentials are skipped |
| 4 | Same, with every role's credentials | Access tests only mean something with the real role (VGU-13148 §7: runs 2 – 5 used a token *assumed* to be L&D) |
| 5 | `API_WRITE=1`, then `pnpm test:api` | **Only with the user's OK.** Leaves records on QA |
| 6 | `API_WRITE=1`, `DB_CHECKS=1`, then `pnpm test:db` | **Only with the user's OK.** Each new DB query has to be shown and OK'd first |

**Prove it on top of the run:**

| Check | How | Proves |
|-------|-----|--------|
| **Break it on purpose** | For each new test: change its **input** so the product's correct answer is different (e.g. send a valid name to a "rejected" test, or call as a role that is allowed), run it, then undo the change. Changing only the expected value proves the line runs, not that it catches a bug — use it only when no input can change the answer. For a UI test, also break a precondition: wrong role, missing data, flag off. **Write and DB tests:** break each one once, inside the approved write run (order 5 for API, order 6 for DB), and add the extra record to *Left on QA* | It goes red, **with a message that says what's wrong**. A test that stays green, or fails in setup instead of at its assertion, goes back to step 3 |
| **Repeat** | `pnpm test:api -g "<ID>" --repeat-each=5` — **read-only tests only** | Not flaky. Never repeat write or DB tests: each repeat leaves more records on QA |
| **Whole suite** | Order 3 – 4 in the table above, with the existing tests | No order or shared-data problems. Stay with `workers: 1` (`playwright.config.ts`): QA data is shared |
| **Trace on failure** | `--trace on` for any test that fails | Evidence for step 5 |

There is no CI in this repo yet, so the local run is the evidence. When CI is added, run once the way CI does (headless, same browser) before the PR.

- **Credentials:** `VYAGUTA_TOKEN_<ROLE>` in `.env`. If tokens fail, the error names the setting to fix.
- **Record the run** right after it finishes, as the next row of §7 *Run results* in the feature's API test pack. One table holds every level: API, UI and DB runs. A row has the run number, the **level**, the **code version** (`git rev-parse --short HEAD`, plus "+ uncommitted changes" when `git status --short` isn't empty), credentials and switches, passed / failed / skipped, and a note for every failure. Also list records left on QA (IDs only).
- **Report:** `pnpm exec playwright show-report`. Statuses are also kept in `test-results/api-results.json`.
- **Done when:** the run is recorded, including the failures; every new test went red when broken on purpose; repeated read-only tests gave n/n identical results.

**UI tests:** the same order applies. Start with one test, headed, with `--trace on`, before running the full suite headless. Sign in once per role and reuse it, not a sign-in in every test. In this repo `tests/ui-test/auth.setup.ts` signs each role in once per run (the `ui-setup` project, a dependency of `ui`) and saves `.auth/<role>.state.json`, built from the role token because sign-in is Google; `pnpm login:as <role>` is not needed for UI tests. Page objects are provided by fixtures, one per class. First used on VGU-13150 (2026-12-03): 25 of 26 UI spec tests passed on QA or were skipped by design, the red one is TC 4.1 (G18).

### 5. Debug failures — QA, AI helps read the output

Every red test gets a verdict before anything else changes. **The first question is always: is the test wrong, or the product?**

| Verdict | Signs | Next | Example from this repo |
|---------|-------|------|---------------|
| **Test problem** | The expected value doesn't match the pack. Setup is wrong. The test's input relies on behaviour the API doesn't have | Fix the test and say what was wrong in the run note. Back to step 3 | Run 2: API-11 used one-character search terms, which QA ignores (VGU-13148 N6), so it now uses 2+ characters |
| **Masked by another defect** | Setup fails because of a known bug, so the test never reaches its own check | Change the setup so the test checks its own thing. The defect stays covered by its own test | Run 4: API-34, 35 failed because their setup sent no logo (DEF-1). Fixed by sending a valid logo by default |
| **Environment** | Firewall, outage, expired credentials, data changed by someone else | Note it. Change the test only if the environment *always* behaves this way, and record that as an observation | The firewall (VGU-13148 N7) blocks attack-looking input with an HTML 403. Run 2: API-13 now treats that 403 as an allowed outcome, with a note. Run 4: API-58 now reads back by ID instead of searching for `<script>` |
| **Product defect** | The product breaks the AC, and the test matches the pack | **Workflow 2.** The test stays red, with its `DEF-n` in a comment | Run 4: API-27 (DEF-1), API-40 (DEF-2) |
| **Requirement gap** | The pack's expected result rests on an assumption the AC doesn't make | Log `Gn` (Workflow 1 step 3). Make the test `fixme` or record the observed behaviour | API-71 records that one-letter searches return everything (VGU-13149 G4) |
| **Flaky** | Passes and fails on the same code | Read-only test: `--repeat-each=10`. Write or DB test: rerun once at a time, only within an approved write run. Fix the wait or the data dependency. Never add retries to hide it | Not seen in the recorded runs; only run 8 was repeated (twice, same result) |

- **Do:** reproduce each failure on its own: a read-only test with `pnpm test:api -g "<ID>" --repeat-each=3`, a write or DB test once, and only within an approved write run (each rerun leaves another record on QA). Add `--trace on` for evidence. Read the response **body**, not only the status.
- **Then ask:** did a test **pass** that should have caught something? DEF-3 passed the status check and was only found by reading the record back.
- **Output:** a verdict and a reason for every failure, written in the run note.
- **Done when:** no failure is left unexplained. A rerun after fixing tests only fails for product defects or noted environment issues.

<details>
<summary>Prompt</summary>

```
These tests failed. For each one, using only the output, response bodies and spec
code below: is it more likely a test problem, a product defect, an environment
issue or a requirement gap? Quote the line that supports your answer and give one
check that would confirm it. Don't change any code and don't loosen any assertion.

FAILURES: <test ID, error, expected vs received, response body — secrets removed>
SPEC: <the test code>
PACK ROW: <the row>
```
</details>

**Never, to make a run green:** loosen an assertion, change the expected value to what the app returned, add `test.skip` without a reason, or add retries. If the pack is wrong, fix the pack first (with its source), then the test.

**Why defect tests stay red here, not `test.fail()`:** `test.fail()` keeps a suite green and flags the fix, but it passes on *any* failure, including a broken setup. In run 4, API-34 and API-35 failed only because DEF-1 broke their setup; under `test.fail()` that would have looked like the expected failure. This repo keeps the correct assertion and lets the test go red, with its `DEF-n` in a comment (API-27, API-40). If CI is added and needs a green suite, `test.fail()` can be used, but it can't tell which failure happened, so pair each one with a separate test that proves its setup works (for DEF-1, a create *with* a logo that passes), and check in the report that it failed at its own assertion. Decide that for API and UI tests together, and update Workflow 2 step 7 to match.

### 6. PR — QA, AI drafts the text

- **Before committing:** `pnpm typecheck` and `pnpm trace` pass. The feature's API test pack (§7 table, run results, §6.3 defects) agrees with the specs.
- **PR hygiene:**
  - [ ] Only in-scope files changed; no unrelated formatting
  - [ ] No `.only`, no `test.skip` / `fixme` without a reason (gap ID, switch or `DEF-n`), no debug `console.log`, no leftover sleeps
  - [ ] No tokens, cookies, real credentials or personal data; no `.env`, `.auth/`, `test-results/` or `playwright-report/` staged
  - [ ] Every red test has its `DEF-n`; every `fixme` has its gap ID
- **Commit:** only when QA asks for it. The pre-commit hook blocks the commit if the matrix, pack and specs disagree. Don't bypass it with `--no-verify`.
- **PR description:**

  ```text
  ## What
  <feature / endpoints>; tests <ID range> (<n> new, <n> fixme); support/ changes, one line each
  Source: <API pack + matrix rows; test-case file>

  ## Coverage
  | Test case / AC | Test ID(s) | Status |
  | --- | --- | --- |
  | VGU-13152 TC 3.5 | API-27 | 🔴 red — DEF-1 (intentional) |
  | VGU-13152 TC 2.7 | API-33 | fixme — blocked by G1 (limit unknown) |
  | <...> | <...> | ✅ |

  ## Evidence
  Runs: <run numbers from the pack's §7 Run results>: <passed / failed / skipped>, credentials and switches
  Broken on purpose: <what was changed per test; each went red at its assertion>
  Repeat: <read-only tests, --repeat-each=n, n/n identical>
  Left on QA: <record IDs, or none>

  ## Known issues
  <red tests and their DEF-n; should-fix findings left; assumptions still unconfirmed>
  Not run: <roles, switches or tests that never ran, and why>

  ## AI use
  Drafted by AI from <pack rows, captures, support/ files>; reviewed against the step 3
  checklist; <n> must-fix and <n> should-fix findings fixed; <n> AI assumptions corrected
  ```

- **Review:** a second person reads the specs against the pack rows (the step 3 checklist), not just the green tick, and can check from the Coverage table that every test case is covered, red, `fixme` or out of scope.
- **After merge:** when a `DEF-n` is fixed, its test should go green without any change. Record that retest in the defect report (Workflow 2 step 7).
- **Done when:** merged, with the run results and open items written in the PR.

---

## Rules of thumb

1. **Context beats prompting.** Give AI real rows and captures, and it invents less.
2. **"Can this assertion ever fail?"** Prove it once by breaking it on purpose.
3. **Expected values come from the requirement**, never from the response or page under test.
4. **Check the effect, not just the status.** A `201` that saved the wrong thing is still a bug.
5. **Red for a defect is a correct result.** Don't loosen it to get a green run.
6. **Test first, product second.** Rule out the test before blaming the app, then go to Workflow 2.
7. **Shared QA is someone else's data too.** Read-only by default. Writes and DB queries need an OK.
8. **A run that isn't written down didn't happen.** Record every run, including failures and skips.
9. **AI drafts, QA decides.** AI is a fast first author and a second reviewer, never the only one.

---

## What each step protects against

| Common problem | Caught at step |
|----------------|----------------|
| Automating a guessed expected result | 1 (`fixme` with gap ID), 2 (prompt), 3 (matches its row) |
| Invented endpoints, fields, status codes or locators | 2 (captures only), 3 |
| Tests that pass whatever the product does | 3 (make it fail once), 4 (break it on purpose) |
| AI's guesses slipping through unnoticed | 2 (assumptions list), 3 (unconfirmed = must-fix) |
| Flaky tests merged | 4 (`--repeat-each` on read-only tests) |
| A reviewer who can't tell what is covered | 6 (Coverage table) |
| `.only`, debug logs or secrets merged | 6 (PR hygiene) |
| A `201` that hides wrong stored data | 2, 3 (check the effect), 5 (did a test pass that shouldn't have?) |
| Duplicate helpers and unreadable specs | 2, 3 (`support/` rules) |
| Test records piling up on shared QA, or DB writes | 1, 3, 4 (`API_WRITE`, `DB_CHECKS`, OK first) |
| Access tests that never ran as the real role | 4 (all roles' credentials) |
| A test bug reported as a product defect, or the reverse | 5 |
| A green run made by loosening assertions | 3, 5 ("Never, to make a run green") |
| Matrix, pack and specs drifting apart | 3, 6 (`pnpm trace`, pre-commit hook) |
| A PR that hides red tests or untested areas | 6 (PR description) |
