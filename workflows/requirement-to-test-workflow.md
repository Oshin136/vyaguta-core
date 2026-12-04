# Workflow 1 — Requirement to Test

**In short:** turn a Jira story into approved test scenarios and, where the story has inputs, a test-data matrix ready for automation. AI drafts and asks questions; QA decides. From step 2 on, every step's result is saved in the ticket's test-case file (and, at step 8, the test-data matrix). When you need proof of the review, commit AI's scenario draft before reviewing it, and git shows exactly what QA changed (step 5). Only your step-1 notes stay private.

**Use it for:** a Jira story or bug fix with acceptance criteria (AC).
**Not for:** exploratory testing with no AC, or investigating a defect.
**Next:** approved scenarios and the test-data matrix go to UI / API automation (Workflow 3, `workflows/test-automation-workflow.md`).

---

## The 8 steps at a glance

| # | Step | Who | You end up with |
|---|------|-----|-----------------|
| 1 | Open and read the ticket | QA | The ticket in front of you + your own notes |
| 2 | AI review of the AC | AI → QA checks | Test-case file started, with the **AC Review** section |
| 3 | Find missing info | AI → QA completes | **Open Questions / Gaps** section (`G1`, `G2` …), posted on Jira |
| 4 | Risk analysis | AI → QA rates | **Risks** section (`R1`, `R2` …) with P0 / P1 / P2 |
| 5 | Generate scenarios | AI | Scenario tables added to the test-case file |
| 6 | QA review | QA | Reviewed test-case file |
| 7 | Approve scenarios | QA signs off | Approved test-case file |
| 8 | Test-data matrix (if the story has inputs) | AI → QA checks | `test-data/VGU-{ticket}-test-data-matrix.md` |

```
1 Ticket ─► 2 AI review ─► 3 Missing info ─► 4 Risks ─► 5 Scenarios ─► 6 QA review ─► 7 Approve ─► 8 Test data ─► Automation
                                 ▲              ▲                          │
                                 └──────────────┴──── new gaps / risks ────┘
```

New gaps or risks found in review (step 6) go back into their sections, and new gaps are posted on Jira as in step 3.

**Always QA's call, never AI's:** the first read of the ticket · what's in scope · risk rating · the review · approval.

---

## Step by step

Most steps have the same parts: **Do** · **Check** · **Output** · **Done when**. Step 6 is a review checklist instead. Prompts are in the fold-outs; replace `{VGU-n}` with the ticket. In Claude Code inside this repo, `CLAUDE.md` loads automatically, so the prompts don't repeat the project rules.

### 1. Open and read the ticket — QA

**Open the ticket — pick one:**

| Way | How | When |
|-----|-----|------|
| **Claude fetches it** (preferred) | In Claude Code, ask: *"Get {VGU-n} from Jira with its AC, parent epic and linked tickets."* Claude reads it through the Atlassian connector set up in `.mcp.json`. | Normal case. The first time, the `atlassian` connector asks you to sign in to Jira; until then Claude can't see tickets. |
| **Paste it** | Copy the summary, description, AC and linked-ticket keys from Jira into the chat. | Connector not signed in, or you only need one ticket. |

Figma isn't connected: attach screenshots of the relevant frames, or paste the Figma link and describe what matters.

- **Do:** read the ticket, AC, Figma and linked tickets **before** asking AI anything. Write 5–10 lines of your own: what the feature does, who uses it, what you'd test first, what's unclear.
- **Why:** these notes are your baseline. Without them, you're checking AI against AI.
- **Output:** your notes — keep them for yourself; they aren't committed.
- **Done when:** you can name every role involved and every module or ticket the feature touches.

**The test-case file** — created in step 2 and filled in step by step, in this order:

| Section | Filled in step |
|---------|----------------|
| Header: ticket, summary, status, Figma link | 2 |
| AC Review | 2 |
| Risks | 4; **Covered by** in 5 |
| Scenario tables (1.1, 1.2 …) | 5, reviewed in 6 |
| Open Questions / Gaps (always last, `CLAUDE.md` rule 8) | 3; **Affected test cases** in 5; updated in 6 |
| Footer: scenario count | 7 |

File name: `test-cases/VGU-{ticket}-{feature-name}.md`.

### 2. AI review of the AC — AI, checked by QA

- **Do:** ask AI to restate the AC and split it into *stated* and *implied* behaviour.
- **Check:** every "stated" line quotes an AC line that really says it. Anything "implied" becomes a question in step 3, not a requirement.
- **Output:** create the test-case file and save the checked result as its **AC Review** section: the stated lines with their AC quotes, then the implied ones and any contradictions. Fix or delete any line that failed your check — don't save AI's raw answer.
- **Done when:** nothing in the AC Review is missing a source.

<details>
<summary>Prompt</summary>

```
For Jira ticket {VGU-n} (summary, AC, linked tickets above):
1. Restate each AC line in one sentence. Quote the AC line it comes from.
2. List behaviour the AC implies but doesn't state. Mark each "implied".
3. List anything that contradicts the AC, Figma or a linked ticket.
Don't add features the AC doesn't mention. If you're unsure, say so.
```
</details>

### 3. Find missing info — AI, completed by QA

- **Do:** ask AI for the questions the AC leaves open, then add your own from step 1.
- **Check:** AI tends to miss unnamed roles, links to other tickets, error states and case-sensitivity. Compare its list with your notes; don't assume it's complete.
- **Output:** the **Open Questions / Gaps** section at the end of the test-case file (`CLAUDE.md` rule 8).
- **Post the gaps on Jira** so the product owner or developers can answer them — one comment on the ticket listing the open gaps. Either:
  - **you post it** yourself, or
  - **ask Claude to post it** through the Atlassian connector. Claude shows you the exact comment first and posts only after you say yes. Never let it post without your OK: a Jira comment is seen by the whole team.
- **Done when:** every gap says which behaviour it blocks (e.g. "name length boundary"), and the open gaps are on the Jira ticket. The gap's **Affected test cases** column stays empty for now — it's filled in step 5, once the scenarios exist.

<details>
<summary>Prompt</summary>

```
From the AC of {VGU-n}, list every testable point it doesn't answer: limits and
boundaries, error message text, validation timing, fallbacks for optional fields,
role access (including roles not named), what "immediately" or "available" means,
and effects on other modules. One question per row, with the behaviour it blocks.
```
</details>

### 4. Risk analysis — AI lists, QA rates

A risk is *something that could go wrong for a user or the business if this feature has a bug*. The risk register decides where testing effort goes: P0 risks get the most and earliest tests.

**4a. List the risks — AI.** Ask AI to go through each area below and list what could fail. Skip an area only if it truly doesn't apply, and say why.

| Area | Ask yourself | Typical risk |
|------|--------------|--------------|
| **Access** | Can the wrong role see or do this — through the UI, a direct URL, or the API? | Employee creates a record by calling the API directly |
| **Validation** | What happens with empty, too long, duplicate, odd-character input? | Duplicate saved because the check ignores case |
| **Data integrity** | Can data be saved wrong, half-saved, or lost? | Record saved but its file upload failed |
| **Integration / dependency** | Which other screens, modules or tickets use this data? | New item doesn't appear in another feature's dropdown |
| **Security** | Can input be used to attack (XSS, file renamed to bypass checks)? | Script in a name field runs on another page |
| **Concurrency** | What if two users, or two clicks, do it at once? | Double-click creates two records |
| **Error & recovery** | What happens on network failure, server error, expired session? | User loses everything they typed |
| **Gaps** | Which open gaps (step 3) could hide a bug? | Unknown max length → no boundary test |

**4b. Rate each risk — QA.** Rate two things, then read the priority from the table.

- **Impact** — how bad if it happens:
  - **High:** data lost or wrong, wrong person gets access, security hole, or another feature/ticket is blocked
  - **Medium:** a main flow fails but there's a workaround, or wrong information is shown
  - **Low:** cosmetic, wording, rare edge case with no data effect
- **Likelihood** — how likely to go wrong:
  - **High:** new or complex logic, many input combinations, touched by an open gap, or failed before
  - **Medium:** standard logic with a few conditions
  - **Low:** simple, reused component that already works elsewhere

| Impact ↓ / Likelihood → | High | Medium | Low |
|---|---|---|---|
| **High** | P0 | P0 | P1 |
| **Medium** | P1 | P1 | P2 |
| **Low** | P2 | P2 | P2 |

*These definitions are a starting point, not a team standard. Replace them with your team's if it has one.*

**Why QA rates, not AI:** AI doesn't know what matters to the business, which areas broke before, or how users really work.

**4c. Write the risk register.** Save it in the test-case file as the **Risks** section, after AC Review:

| ID | Risk | Area | Affects | Source | Impact | Likelihood | Priority | Covered by |
|----|------|------|---------|--------|--------|------------|----------|------------|
| R1 | *What could fail* | Access | *Role / module* | *AC line or `Gn`* | High | Medium | P0 | *Test IDs — filled in step 5* |

- **Done when:** every risk has a source (an AC line, a gap or a linked ticket), an impact, a likelihood and a priority. **Covered by** stays empty for now — it's filled in step 5.

<details>
<summary>Prompt</summary>

```
For {VGU-n}, using the AC and gaps G1–Gn, list the risks area by area:
access (UI, direct URL, API), validation, data integrity, integration with other
modules or tickets, security, concurrency, error and recovery, and open gaps.
For each risk give: what could fail, the area, who or what it affects, and its
source (the AC line, gap or linked ticket). Don't rate impact, likelihood or
priority — QA does that. If an area doesn't apply, say why.
```
</details>

### 5. Generate scenarios — AI

- **Do:** give AI the AC Review, gaps and rated risks; ask for scenarios in the test-case table format. AI also fills the two link columns left empty earlier: **Covered by** in Risks, and **Affected test cases** in Open Questions / Gaps.
- **Check:** a quick look only — that both link columns are filled and point to scenario IDs that exist. The row-by-row review is step 6.
- **Output:** draft scenario tables in the test-case file, between Risks and Open Questions / Gaps.
- **Done when:** every P0 and P1 risk has at least one scenario under **Covered by**, and every gap lists its affected test cases (or says "none yet" with a reason).
- **Optional — commit the draft before step 6** when you need a record of the review (an audit, training, or evidence that AI output was checked). Use a message like `VGU-{ticket}: AI draft scenarios`, and don't edit anything first. After step 6, the diff to your next commit shows every change QA made. Commit yourself, or ask Claude to (it commits only when you ask). Skip it for everyday tickets: the draft is rarely looked at again, and it puts unreviewed scenarios in the branch history.

<details>
<summary>Prompt</summary>

```
Write test scenarios for {VGU-n} as tables: ID | Scenario | Steps | Expected Result.
Cover every P0 and P1 risk in the risk register, and add the scenario IDs to its
"Covered by" column. Add the affected scenario IDs to each gap's "Affected test
cases" column. Follow the project rules in CLAUDE.md.
Where a result depends on an open gap, write "(blocked by Gn)" — don't guess the answer.
Expected results must say where and what (field, message, list, status).
```
</details>

### 6. QA review — QA only

Go through the draft row by row and label each problem:

| Label | What it looks like | Example |
|-------|--------------------|---------|
| **Hallucination** | A feature not in the AC | "User can delete the record" when the AC only covers creating it |
| **Wrong fact** | Goes against the AC | Accepts GIF uploads when the AC allows PNG and JPG only |
| **Generic** | Can't be passed or failed | "List is updated" |
| **Duplicate** | Same check twice | Two rows both test an empty name |
| **Missing** | A required check isn't there | No API-level role test, no exact size boundary |
| **Hidden gap** | Guesses the answer to an open question | "Error shown if backend treats it as duplicate" → write "(blocked by G2)" |

Also check:
- [ ] Each role has a positive test, a UI negative test, and a direct-URL / API negative test.
- [ ] The form and upload checklists in `CLAUDE.md` (rules 4 and 5) are covered.
- [ ] Every P0 and P1 risk is covered by at least one scenario.
- [ ] New gaps found here are added to Open Questions / Gaps and posted on Jira, the same way as in step 3.

**Done when:** no Hallucination, Wrong fact or Hidden gap is left, and every row passes or fails on something you can see. If you committed the draft in step 5, commit the result now (`VGU-{ticket}: QA review`); the diff between the two is the review record.

### 7. Approve scenarios — QA signs off

The QA who ran the workflow approves; no lead or peer sign-off is needed. Because no second person checks it, this step is a deliberate second read, not a formality.

- **Do:** read the reviewed file once more, end to end. Count the scenario rows yourself and put the count in the footer.
- **Check:** the link columns still match after the step-6 edits — no **Covered by** or **Affected test cases** entry points to a scenario that was removed or renumbered.
- **Output:** approved `test-cases/VGU-{ticket}-{feature-name}.md` — AC Review, Risks, scenarios, Open Questions / Gaps.
- **Done when:** you'd hand the file to another tester without explaining anything.

Don't build test data before this point: if scenarios change in review, the test data has to change too.

### 8. Test-data matrix — only if the story has inputs

Inputs = form fields, file uploads, search or filter, API request bodies (`CLAUDE.md` rule 9). No inputs → skip this step.

- **Do:** ask AI to build the matrix from the **approved** scenarios, using `templates/test-data-matrix-template.md` and the rules in `.claude/rules/test-data.md`.
- **Check:** every input has valid, invalid and boundary values; every row has a **TC Ref** to the scenario it serves; no limit is invented — where the AC is silent, the row uses a working assumption that cites the gap (`Gn`) or a data question (`Dn`).
- **Output:** `test-data/VGU-{ticket}-test-data-matrix.md` (`TD-01`, `TD-02` …).
- **Done when:** every input-related scenario has its data, and `pnpm trace` passes.
  `pnpm trace` only checks that the matrix is in `test-data/` and, once API tests exist, that their links to matrix rows are valid. It does **not** check TC Refs or values — that's your check above.
- **Next:** the matrix and approved scenarios are the input to UI / API automation.

<details>
<summary>Prompt</summary>

```
Build the test-data matrix for {VGU-n} from the approved scenarios in
test-cases/VGU-{ticket}-{feature-name}.md, using templates/test-data-matrix-template.md.
For every input: valid, invalid and exact boundary values. Every row has a TC Ref.
Never invent a limit: where the AC is silent, use a working assumption that cites
the gap (Gn) or a new data question (Dn).
```
</details>

---

## When a gap is answered

Gaps are often answered after approval — days later, in a Jira comment. When one is:

1. **Record the answer.** In Open Questions / Gaps, change the gap's **Status** from *Open* to *Answered*, with the answer and where it came from (e.g. "Answered — max 100 characters, PO comment on VGU-n, 2026-12-05"). Don't delete the row: the ID is never reused.
2. **Update the AC Review** if the answer adds a rule. Mark the line as coming from the gap answer, not the AC.
3. **Unblock the scenarios.** Every scenario that says "(blocked by Gn)" gets the real expected result. Add scenarios if the answer creates new behaviour to test (e.g. a new boundary).
4. **Re-rate the risks** whose source is this gap: the likelihood often drops once the rule is known.
5. **Update the test data.** Rows whose working assumption cites `Gn` get the real values (step 8 rules).
6. **Re-approve** (step 7) and commit, e.g. `VGU-{ticket}: G3 answered`.

If the answer contradicts a scenario that's already automated, tell whoever owns the automation — the test now checks the wrong thing.

---

## What each step protects against

| Common AI problem | Caught at step |
|-------------------|----------------|
| Invents features the AC doesn't have | 2, 6 |
| States a wrong rule as fact | 2, 6 |
| Misses role and API-bypass tests | 4, 5, 6 |
| Misses effects on other tickets or modules | 1, 4 |
| Hides open questions inside expected results | 3, 6 |
| Tests everything equally instead of what matters most | 4 |
| Test data built for scenarios that later change | 7, 8 |
| QA reviews AI output with no view of their own | 1 |
| No record of what AI wrote vs what QA changed | 5, 6 (optional draft and review commits) |
| Tests stay blocked or wrong after a gap is answered | When a gap is answered |
