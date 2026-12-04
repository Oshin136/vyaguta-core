# Personal AI usage playbook for QA

**Status:** AI draft written 2026-12-04 from what this repo and the QA sessions show. **QA has not reviewed or edited it.** Every rule names the evidence that earned it. Where there is no evidence, it says so.

Not tied to one ticket. It sits beside the three workflows and does not replace them: `requirement-to-test-workflow.md`, `defect-investigation-workflow.md`, `test-automation-workflow.md`.

---

## 1. The short version

1. AI drafts; QA decides. Severity, approval, verdicts on failures and "is this a requirement" are QA's.
2. Nothing is a requirement unless it quotes the ticket. Everything else is a gap.
3. A claim is *confirmed* (a run, file or capture shows it), *likely* or *not checked*, never just "true".
4. A test is not done until it has failed for the right reason. (Skipped for VGU-13150 by QA on 2026-12-04, so those tests are not done in this sense.)
5. Reviewer output is model output. Check each finding in the file before it counts.
6. Shared QA database and environment: read-only, ask before every query, no cleanup exists.
7. Never paste or print a secret. Name the file and the kind, not the value.

---

## 2. Rules, and the evidence behind each

| # | Rule | Evidence that earned it | Source |
|---|------|-------------------------|--------|
| 1 | Give AI the AC text and ask it to split *Stated* (with a quote) from *Implied* | A vague prompt produced hallucinated scenarios (the two earlier summaries list 5 and 4) and accepted GIF, SVG and WebP uploads the AC forbids | `artifacts.md` 1F rows |
| 2 | A tester's answer is labelled *QA answer*, not promoted to the AC | The QA answer "the five cards add up to All" was contradicted by a capture (Certified includes Expiring Soon: 37, not 35); QA then confirmed the overlap (G15) | pack N3; test-case G15 |
| 3 | An undecided expected result says "blocked by Gn", never a guess | TC 2.4 guessed a duplicate-name answer and was caught by the governance review; later, TD-37 expected 0 rows for an email search while the search box says "Email" (G21) | `reports/VGU-13148-certifications-governance-review.md`; `reports/VGU-13150-certification-detail-governance-review.md` |
| 4 | Capture the real call before writing API tests | One HAR capture of VGU-13150 gave E7 – E10 and answered A4 (the six counts are in `meta.counts`); A1 is still open | VGU-13150 pack §1, §5 |
| 5 | Expected values come from the test case or the API, never from the page under test | A UI test took the card counts from `meta.counts`, which is what the cards show; review changed it to count the holders | `.claude/rules/ui-tests.md` rule 3; spec TC 3.2 |
| 6 | A red result gets a verdict before any fix: test problem, requirement gap, or defect | API-89 and two DB-02 runs were test faults; TC 4.1 was an out-of-date AC (QA verdict, G18); none was a defect | testing summary `reports/VGU-13150-certification-detail-testing-summary.md` §3 |
| 7 | Do not make a test green to hide a gap: keep the assertion, record the question, park with `fixme` and its Gn in the title | TC 1.4b (G16) and TC 8.6 (G19) | UI spec; test-case file |
| 8 | Read a record back; a success message proves nothing | DEF-3: the create response showed the full name while the stored name was cut off at an emoji | `defects/VGU-13152-issuer-name-emoji-truncated-defect.md` |
| 9 | One check is "seen once", not "confirmed" | DEF-3 was first written "confirmed" after one run and corrected to "probable". 401 / 403 / 404 were pinned only after 3 repeats | governance review (13148); pack §7 run 5 |
| 10 | Verify a reviewer's finding in the file before acting | One review said three exports were unused; they are used inside their own file, so only the `export` was dropped. Another review's SQL-guard finding (`--` without a space) was real and fixed | session record; `utils/db/db.ts:76`; governance review (13150) |
| 11 | After any bulk edit, run `pnpm typecheck`, `pnpm trace` and count the tests | A scripted edit deleted a block of `SEED_H` tests; the test count showed it, and it was restored | session record (code-review fixes) |
| 12 | Write down every run: level, code version, passed, failed, skipped, a note per failure | Runs 1 – 4 have no code version and one run lost its totals; they can't be tied to code | pack §7 |

---

## 3. Where AI helped, and where it did not

| Helped | Source |
|--------|--------|
| Drafting 77 scenarios, 26 risks and an 87-row data matrix quickly from the AC; QA then reviewed what mattered | test-case file; matrix |
| Finding mismatches between files (stale counts, "assumed" wording after a run pinned a status, a gap list that didn't match its table) | governance review (13150) |
| Writing page objects and tests in a fixed shape, and rewriting them after review | `pages/`, `tests/ui-test/` |

| Failed or needed a human | Source |
|--------------------------|--------|
| Invented requirements and expected values; overstated certainty | rules 1 – 3, 9 |
| Wrote tests that could not fail (a status-code-only check, expected values read from the page) | rule 5; `.claude/rules/api-tests.md` |
| Printed a database password once during a secrets scan (the file was local and untracked, but it reached the conversation). The password still needs rotating | `reports/VGU-13148-certifications-governance-review.md` |
| Left a guard hole in its own SQL check (comments, then `--`) | `utils/db/db.ts`; governance reviews |

---

## 4. Which tool for which task

| Task | Use | Check before you rely on it |
|------|-----|-----------------------------|
| Jira story → scenarios | `/req-to-test <ticket> [step]` → `workflows/requirement-to-test-workflow.md` | Every expected result has a quote, a QA answer or "blocked by Gn" |
| Failing test or odd response | `/defect-investigation` → `defect-investigation-workflow.md` | Each cause is tied to a check that confirmed or ruled it out |
| New or changed API / DB / UI tests | `/test-automation <ticket> [step]` → `test-automation-workflow.md` | Seen failing at its own assertion (or the skip is written down) |
| One-off QA task (log, bug report, RCA, summary) | `prompts/prompt-library.md` | The prompt's own *Check* line |
| Review a deliverable for invented claims, SQL, secrets, overstated conclusions | `templates/governance-checklist-template.md` | Findings checked in the file; secrets named by file and kind only |

---

## 5. Safety rules this project adds

- QA only; never production. The environment is shared and nothing created can be removed, so writes are off by default (`API_WRITE`, `UI_WRITE`, `SEED_*` switches).
- Database: `SELECT` and `SHOW` only, through `utils/db/db.ts`, one named function per question, show the query and wait for an OK before every run. A guard can be fooled; it is not the same as a read-only database user, which does not exist here.
- `.env` and `.auth/` are never read into a conversation or committed; they are gitignored and were checked to be untracked and absent from history (governance review 13150).
- Personal data (names, emails) never goes into repo files; use record IDs and role names.
- Nothing is committed or published unless QA asks.

---

## 6. Evidence index

| Area | What | Where |
|------|------|-------|
| Requirement to test | Workflow 1 | `workflows/requirement-to-test-workflow.md`, `.claude/commands/req-to-test.md` |
| Defect investigation | Workflow 2 | `workflows/defect-investigation-workflow.md`, `.claude/commands/defect-investigation.md` |
| Test automation | Workflow 3 and the generic test rules | `workflows/test-automation-workflow.md`, `.claude/rules/api-tests.md`, `.claude/rules/ui-tests.md`, `.claude/rules/db-tests.md`, `.claude/commands/test-automation.md` |
| Prompts | Prompt library | `prompts/prompt-library.md` |
| Governance review | Checklist and two reviews | `templates/governance-checklist-template.md`, `reports/VGU-13148-certifications-governance-review.md` (title says VGU-13152), `reports/VGU-13150-certification-detail-governance-review.md` |
| Capstone VGU-13150 | Requirements | `test-cases/VGU-13150-certification-detail.md`, `test-data/VGU-13150-test-data-matrix.md` |
| Capstone VGU-13150 | Tests and runs | `api-test-packs/VGU-13150-certification-detail-api-test-pack.md` (§7 runs 1 – 11, §8 DB-02), `tests/api-test/`, `tests/ui-test/`, `tests/db-test/` under `people/learning-and-development/`, `pages/`, `utils/`, `auth/` |
| Capstone VGU-13150 | Testing summary | `reports/VGU-13150-certification-detail-testing-summary.md` |
| Playbook | This file | `workflows/ai-usage-playbook-workflow.md` |
| All | Published pages and index | `artifacts.md` |

Not in the bundle yet: a commit (nothing is committed), the Jira gap comment (drafted, not posted).

---

## 7. What this playbook does not claim

| Unsupported claim | Why |
|-------------------|-----|
| "These rules prevent hallucinations" | They caught the ones listed above; what they missed is, by definition, not listed |
| "QA has reviewed this" | The status line says otherwise |

## Limits

One QA engineer, one project (Vyaguta L&D), five days. Evidence is from the repo files named in each row and from the session records; where a row cites "session record" there is no file that holds it.
