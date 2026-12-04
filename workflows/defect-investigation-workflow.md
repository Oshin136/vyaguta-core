# Workflow 2 — Defect Investigation

**In short:** go from a failure — a red test, an odd response, a bug report — to a confirmed defect with a root cause you can defend, or to a clear "not a defect". **AI brings breadth:** many possible causes, each linked to the evidence. **QA brings proof:** a check that confirms or rules out each one. Nothing counts as a cause until a check confirms it.

**Use it for:** any failure seen in manual testing, an automated run (UI, API or DB tests), or a report from someone else.
**Not for:** writing test scenarios from a story (Workflow 1).
**Ends with:** a defect report in `defects/`, raised in Jira, with a test that catches it — or a recorded reason why it isn't a defect.

---

## The 7 steps at a glance

| # | Step | Who | You end up with | Move on when |
|---|------|-----|-----------------|--------------|
| 1 | Failure triage | QA | One-line failure statement | Reproduced, or recorded as not reproducible (n/n runs) |
| 2 | Evidence pack | QA (AI can help read it) | Evidence items `EV1`, `EV2` … + known unknowns | Every item says where and when it came from |
| 3 | AI hypotheses | AI | Contradictions + hypothesis table `H1`, `H2` … | Every layer considered; each hypothesis has a check |
| 4 | QA validation | QA | A verdict per hypothesis + a verdict for the failure | Every hypothesis has a verdict and the check behind it |
| 5 | Root cause analysis | QA (AI drafts wording) | Layer, mechanism, chain of events, impact, test gap | Nothing claims more than the checks showed |
| 6 | Defect report | AI drafts → QA checks | `defects/VGU-{ticket}-{short-description}-defect.md` | A developer could start without asking you anything |
| 7 | Raise, test, retest | QA | Jira bug, a test that catches it, retest result | Bug in Jira, test exists, retest recorded after the fix |

```
1 Failure ─► 2 Evidence ─► 3 AI hypotheses ─► 4 QA validation ─┬─► defect ─► 5 RCA ─► 6 Report ─► 7 Raise & retest
                  ▲                                             │
                  └──────── can't tell: collect more ───────────┤
                                                                └─► not a defect ─► fix the test / log a gap / note the env issue
```

**Always QA's call, never AI's:** whether it reproduces · whether it's a defect · what the root cause is · severity · what goes into Jira.

**Before sharing anything with AI:** remove tokens, cookies, passwords and `.env` values, and crop or blur personal data (names, emails) in screenshots and responses. Use record IDs instead.

**Simple, obvious bugs** (one response clearly breaks the AC, e.g. a missing validation): steps 2–4 can be short — one or two evidence items, the one hypothesis that fits, and the check that confirms it. Don't skip them: the evidence and the verdict still go in the report.

---

## Step by step

Most steps have the same parts: **Do** · **Check** · **Output** · **Done when**. Prompts are in the fold-outs. In Claude Code inside this repo, `CLAUDE.md` and the defect rules (`.claude/rules/defects.md`, `.claude/rules/evidence.md`) load automatically.

### 1. Failure triage — QA

Work out exactly what failed before asking anyone, human or AI.

**Failures from an automated run: triage the whole run first.** Run `/triage-failures` (the failure-triage assistant, `utilities/failure-triage-design-note.md`). It sorts every failure in the run into a likely cause and links it to a known `DEF-n`, `Gn` or finding; you give each row a verdict. Rows you close as a known cause stop there. Rows marked "Possible new defect" or "Can't tell", and any row whose category you changed, continue here: take the test ID, error and grouping from the triage table, answer the questions below that it doesn't cover (reproduce, rule out the obvious), and go on to step 2. *Status: built and tested (Day 6, 2026-12-04, design note §6) on 2 real failing runs plus made-up inputs. Known weakness: a known-defect test failing a new way is first labelled as the known defect — always compare the received result with the defect's actual result.*

| Question | Why it matters |
|----------|----------------|
| Which test or flow, which step, which assertion? | The error message can mislead (e.g. a "30 s timeout" after 6 s) |
| Expected vs received, exactly? | `Received: 0` means "empty", not "wrong value" |
| Environment, role, browser, branch, commit, time (UTC)? | The right code on the wrong environment is a common cause |
| Once, sometimes, or every time? | n/n identical failures rules out flakiness |
| One test or a group, failing at the same step? | A shared setup step (sign-in, test data) can fail many tests at once |
| Did a **passing** test miss it? | A green check can hide a failure underneath (e.g. UI fine, nothing saved) |

- **Rule out the obvious:** is QA up? Is your session or token still valid? Did someone change the shared test data? Is the test's expected value right?
- **Reproduce it:** run the same steps again, at least twice. For a read-only automated test: `pnpm test:api -g "<test ID>" --repeat-each=5`. DB tests are **not** read-only tests: their database queries are `SELECT` only, but each run first creates records through the API (DB-01 makes a certification and a tag, which stay on QA), so treat them like write tests. A write test or DB test leaves a record on QA every run, so rerun it only as often as you need, only within an approved write run, and note the records left.
- **Output** — one line:
  `<test or flow> fails at <step> on <env, commit>: expected <X>, got <Y>, <n/n> runs.`
- **Done when:** someone else could repeat it from your line and notes.

**Fails only sometimes?** Still investigate, but say so in every later step: intermittent failures point to timing, concurrency, caching or shared data, and their cause is harder to confirm.

### 2. Evidence pack — QA, AI can help read it

Collect evidence **before** forming a theory. Each source answers a different question; none is enough on its own.

| Source | Answers | Watch out for |
|--------|---------|---------------|
| **Screenshot / video / Playwright trace** | *Where* the app ended up | Very different causes look the same on screen (expired session, failed sign-in, outage, early capture) |
| **Browser console / test output / CI log** | *What happened, in what order* | A line no tool actually printed ("Note: …") is a **claim, not evidence** |
| **API request + response** (DevTools → Network, HAR, or a direct call) | *What the server said* | Read the **body**, not just the status: `200` with `"status": "queued"` isn't "saved" |
| **Database** — read-only, a named query in `utils/db/db-queries.ts`, shown to you and OK'd first (Database Rules in `CLAUDE.md`) | *What was actually stored* | Check timing against the API call; a missing record leaves no trace |
| **Config / feature flags** — if you have access, or ask the dev team | *Why this environment behaves this way* | Flag off, partial rollout, different settings per environment |
| **`git diff` against the last green run** (test code; app code if you can see it) | *What changed* | A **removed** line is invisible without the diff |
| **Server logs** — usually via the dev team | *The error behind a 500* | Match the time and request ID |

**Compare UI and API first.** If the API response is already wrong, it isn't a UI bug; if the API is right and the screen is wrong, it is. This one comparison often halves the search.

**Evidence pack template:**

```text
FAILURE:     <one-line statement from step 1>
ENVIRONMENT: <env, URL, role, browser, branch, commit, run time UTC>

[EV1] Test / steps:          <file + relevant lines, or manual steps>
[EV2] Console / test output: <excerpt with timestamps>
[EV3] API request + response: <method, URL, status, full body — secrets removed>
[EV4] Screenshot / trace:    <file or description>
[EV5] DB / config / flags:   <query + result, or "not available">
[EV6] Diff vs last green:    <git diff, or "not available">

KNOWN UNKNOWNS: <what I couldn't get, and why>
```

- **Check:** every item has a source and a time; secrets and personal data are removed.
- **Done when:** you have the user-visible symptom *and* at least one lower layer (network, API or DB). Anything missing is listed under KNOWN UNKNOWNS — it limits what step 3 can conclude.

### 3. AI hypotheses — AI

Use AI for **breadth**: every plausible cause, linked to the evidence, plus anything that doesn't add up. Don't let it decide the answer.

- **Do:** give AI the failure line and the evidence pack.
- **Check:** every hypothesis cites evidence (`EV#`) for *and* against, and has one concrete check. Throw out any stated as fact or with no check.
- **Output:** the hypothesis table below. It feeds step 4; the hypotheses that get ruled out are kept for the report.
- **Done when:** every layer that could be involved (UI, API, database, configuration, the test or test data) has at least one hypothesis, or a reason it can't be involved.

<details>
<summary>Prompt</summary>

```
I'm investigating a failure. Below are the failure statement and an evidence pack.

1. CONTRADICTIONS — before anything else, list anything that doesn't add up
   (timings, counts, line numbers, duplicate results, log lines that aren't real
   tool output). Treat such lines as claims, not evidence.
2. HYPOTHESES — every plausible root cause, ranked by evidence. For each:
   a. one sentence
   b. layer: UI, API, database, configuration, or the test / test data
   c. supporting evidence (quote it, cite [EV#])
   d. contradicting evidence (quote it, cite [EV#])
   e. confidence: High / Medium / Low
   f. symptom or cause?
   g. the single most targeted check to confirm or rule it out
3. PIVOTAL CLUE — the most telling piece of evidence, and why.
4. WHAT YOU CAN'T TELL — which missing evidence would change your ranking.

Don't suggest fixes. Don't invent details that aren't in the evidence.

FAILURE: ...
[EV1] ... [EV6] ...
```
</details>

**Hypothesis table:**

| # | Hypothesis | Layer | For [EV#] | Against [EV#] | AI confidence | Cause / symptom | Check |
|---|------------|-------|-----------|---------------|---------------|-----------------|-------|
| H1 | | | | | | | |

**Common AI mistakes — watch for them:**
- **Wrong ranking.** The real cause can be rated Low while its check is still the right one. Trust its *checks* more than its *confidence*.
- **Invented details.** Made-up locators, endpoints, file changes or config values.
- **Blind to what it wasn't given.** Without the diff it can't see removed lines; without the test code it can't spot an assertion that can never fail.
- **Believes claims in the evidence.** "Parallel workers reset the data", "the feature shipped". Push back until something shows it.
- **Symptom as cause.** "The URL check fails" is *where* it broke, not *why*.

### 4. QA validation — QA only

Prove or rule out **each** hypothesis with a check you can actually run. Only then does an AI suggestion become a finding. Run the cheapest checks first.

**Checks by hypothesis type:**

| Type | Check |
|------|-------|
| **Test code bug** | Ask: *can this assertion ever fail?* Change the expected value on purpose and confirm the test goes red |
| **Test data** | Is the record the test relies on still there, unchanged? Someone else may share the QA data |
| **Auth / session** | Token expiry vs run time; check `VYAGUTA_TOKEN_<ROLE>` in `.env` |
| **Timing / race** | Re-run with a trace (`pnpm test:api -g "<test ID>" --trace on`); does the step wait (auto-retrying assertion) or read once? |
| **Flakiness** | Read-only test: `pnpm test:api -g "<test ID>" --repeat-each=10`; n/n identical failures ⇒ not flaky. Write or DB test: a few single reruns in an approved write run (each leaves a record on QA) |
| **UI vs API** | Send the same request directly. Wrong there too ⇒ not a UI bug |
| **API vs stored data** | Read it back through a GET, or the DB (read-only, with OK). Response ≠ stored ⇒ the response isn't telling the truth |
| **Input-dependent** | Change one value at a time; find the smallest input that fails and the largest that works |
| **Environment / config** | Compare with another environment or a known-good record; ask the dev team for the setting |
| **Regression** | `git diff` against the last green run; if you can't see app code, ask what was deployed |

**Verdict per hypothesis:**

| Verdict | Meaning |
|---------|---------|
| ✅ **Root cause** | Passes the root-cause test below — all four points |
| 🟡 **Probable cause, not confirmed** | Best fit for the evidence, nothing contradicts it, but the root-cause test can't be completed from where you are (no backend code, logs or DB access). Go on to step 5 with the check that would confirm it written down |
| ✅ **Separate bug** | Real, but not why this failure happened. Investigate and report it separately |
| 🟡 **Partly** | True but incomplete; something else is also needed |
| ❌ **Ruled out** | A check contradicts it. Record the check |
| ❌ **Noise** | Happened, but after or unrelated to the failure (timestamps show it) |
| ❓ **Can't tell** | Nothing leans either way yet, and more evidence *can* be had. Go back to step 2 |

**Root-cause test — a hypothesis is the root cause only if all are yes:**
1. **Ask "why" until you can't** — the cause, not just where it broke.
2. **Fits all evidence** — every log line, screenshot and response body is either explained or shown to be noise.
3. **Reproducible on demand** — you can make it fail again by recreating the condition.
4. **Timeline holds** — the cause happens before the effect.

**If you can't get to all four** — common when you test from outside, without the backend code or logs — don't stretch the claim, and don't loop back to step 2 for evidence you can't get. Mark the best fit **Probable cause, not confirmed**, name the **probable layer** with its evidence, and write down the check that would confirm it (for the dev team, or a DB query waiting for OK).

**Then decide the failure verdict:**

| Failure verdict | When | Next |
|-----------------|------|------|
| **Product defect** | The product breaks the AC, a test case, or a clear expectation (data loss, wrong access, crash) | Step 5 |
| **Defect, expected result unclear** | Something is wrong, but the AC doesn't say what's right | Step 5; the report names the gap ID and lists the acceptable outcomes |
| **Test problem** | Wrong expected value, bad test data, an assertion that can't fail, a flaky wait | Fix the test — see *Not a defect after all* |
| **Environment issue** | QA down, config different, data changed by someone else | Note it; retest when stable |
| **Requirement gap** | The AC is silent and nothing is clearly wrong | Log a gap — see *Not a defect after all* |

- **Done when:** every hypothesis has a verdict and the check behind it, and the failure verdict is written down.

### 5. Root cause analysis — QA, AI can draft the wording

Keep it to what the checks showed. Overstating the cause is the most common mistake here.

- **Probable layer:** for each layer involved, the finding and its basis (the check, `EV#`). Several layers can contribute.
- **Mechanism:** the exact *how* — **confirmed** only if it passed the root-cause test (✅ Root cause); for a 🟡 Probable cause, **not confirmed**, with the check that would confirm it.
- **Chain of events:**

  ```text
  <root cause, or probable cause if not confirmed>
        │
        ▼
  <mechanism step>
        │
        ▼
  <visible failure: the error or wrong value seen>      ◄── symptom
        │
        ▼
  <trace left behind: screenshot, response, stored record>

  Noise: <events that happened but didn't cause it, and why>
  ```

- **Ruled out:** each ruled-out hypothesis and the check that ruled it out — so nobody repeats it.
- **Separate bugs:** anything real found along the way, each investigated and reported on its own.
- **Impact**, split three ways: **confirmed** (shown by a run or response) · **likely, not tested** · **not checked** (related areas no one has looked at).
- **Severity:** set by QA from the confirmed impact, in one line, using the impact scale from Workflow 1, step 4b:
  - **High:** data lost or wrong, wrong person gets access, security hole, or another feature/ticket blocked
  - **Medium:** a main flow fails but there's a workaround, or wrong information is shown
  - **Low:** cosmetic, wording, rare edge case with no data effect

  Priority is left to triage.
- **Test gap:** did any test **pass** while the bug existed? Why did existing tests miss it? Which test will catch it now?
- **Done when:** nothing in the RCA says more than the evidence shows.

<details>
<summary>Prompt</summary>

```
From the validated findings below, draft the root cause section.
For each layer: the finding and its basis (the check, [EV#]). Mark the mechanism
"confirmed" only if the findings say it passed the root-cause test; otherwise
"not confirmed", with the check that would confirm it. Draw the chain of events
and list noise separately. List each ruled-out hypothesis with its check. Split
impact into confirmed / likely, not tested / not checked. Say which tests passed
while the bug existed and why. Don't add any cause, impact or figure not in the findings.
```
</details>

### 6. Defect report — AI drafts, QA checks

- **Do:** ask AI to draft the report in the format of `.claude/rules/defects.md`, including **Ruled out** and **Test gap**.
- **Check:** every claim has a source; every value in the steps is exact; nothing labelled *confirmed* rests on a guess; no tokens or personal data.
- **Output:** `defects/VGU-{ticket}-{short-description}-defect.md`. Give it the next free `DEF-n` and add its row to the API test pack's Defects list, linking to the report — `.claude/rules/ids.md` defines every `DEF-n` there, even for a defect found in the UI.
- **Done when:** a developer could reproduce it and start fixing without asking you anything.

<details>
<summary>Prompt</summary>

```
Write the defect report for this failure in defects/, following .claude/rules/defects.md
and .claude/rules/evidence.md, including Ruled out and Test gap. Use only the failure
line, evidence pack, hypothesis verdicts and RCA below. Where a field has no evidence,
write "Not captured" or "Not checked" — don't fill it in.
```
</details>

### 7. Raise, test, retest — QA

- **Raise it in Jira** — either:
  - **you create the bug** yourself, or
  - **ask Claude to create it** through the Atlassian connector. Claude shows you the exact ticket first and creates it only after you say yes.

  Then record the Jira key in the report's **Status**.
- **Close the test gap:** add a test that catches it.
  - **API test:** take the next free `API-nn`, add its row to the API test pack, then the test to the spec in `tests/api-test/`, and run `pnpm trace` — it fails if a test ID in the code has no row in the pack.
  - **UI test:** there are no UI tests in this repo yet. Note in the report which UI test is needed, for when they're added.
  - While the bug is open, the test **asserts the expected result and stays red**, with a comment naming the `DEF-n` — this repo's convention. Never weaken an assertion to make it green. If no test can be written yet, say why in the report.
- **Check the test can fail:** it's red now, against the bug. Confirm that's for the right reason (the assertion, not a setup error).
- **Retest after the fix:** the test goes green; repeat the report's steps; then check the related areas listed under *Not checked*. Update **Status** (Fixed / Closed) with the date and result.
- **Done when:** the bug is in Jira, the report links to it, a test catches it, and the retest is recorded.

---

## Not a defect after all

When step 4's verdict isn't a product defect, close it out so it doesn't come back:

- **Test problem:** fix the test or test data; say in the commit what was wrong. If the assertion could never fail, check other tests written the same way.
- **Environment issue:** note what was wrong and when — in the run notes of the API test pack (Run results) for an automated run, or as a comment on the ticket you were testing. Rerun once it's stable.
- **Requirement gap:** add `Gn` to the ticket's test-case file and post it on Jira (Workflow 1, step 3).

---

## Rules of thumb

1. **Evidence before theory.** Collect first, prompt second.
2. **AI for breadth, QA for proof.** Trust AI's checks more than its confidence.
3. **Read the body, not the status code.**
4. **A log line is only a claim** until you know a tool printed it.
5. **Get the diff.** Removed lines are invisible otherwise.
6. **"Can this assertion ever fail?"** Ask it of every test that passed while the bug existed.
7. **"Not confirmed" is an honest answer.** A probable cause with its evidence beats a confident guess.
8. **The running app decides.** AI, answer keys and people can all be wrong.

---

## What each step protects against

| Common problem | Caught at step |
|----------------|----------------|
| Reporting a failure that doesn't reproduce, or was a test or environment problem | 1, 4 |
| Blaming the UI for an API bug (or the reverse) | 2 (compare UI and API), 4 |
| Theorising before the evidence is in | 2 |
| AI believing invented log lines or claims | 2, 3 (contradictions first) |
| Taking AI's first guess or its confidence as the cause | 3, 4 |
| Overstating the root cause | 4 (root-cause test), 5 |
| The same dead end investigated twice | 5 (ruled out) |
| A report developers can't reproduce | 1, 6 |
| Tokens or personal data pasted into AI or a report | Before step 1, 2, 6 |
| A test that passes while the bug exists; the bug coming back unnoticed | 5 (test gap), 7 |
