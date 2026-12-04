# VGU-13152 (Add New Issuer) — Governance & Hallucination Review

**Date:** 2026-12-03 · **Checklist used:** `templates/governance-checklist-template.md`
**What was reviewed:** the VGU-13152 files only: test cases, test data, the issuer API tests and DB checks, the DEF-3 defect report, and the testing summary and productivity report that cover it. Shared files (the API pack, the DB guard, `artifacts.md`) are included where they touch this ticket.
**Not reviewed:** VGU-13149 and VGU-13151. A first review covered all three tickets (84 findings in total), but the reviewers' lists were not saved per ticket, so no count is given here for VGU-13152 alone.
**How:** AI reviewers checked the files against the checklist's four questions. Their reports are AI output. Where I checked a finding myself, it says **(checked)**.

---

## Summary

- **All 8 serious (*must-fix*) problems from the first review are fixed.** Five of them touch VGU-13152 files or the shared files it uses.
- **Medium and minor problems are still open.** They are listed below, but I cannot give a reliable count for this ticket alone.
- **No password or token is in git** (files or history).
- **The most common problem:** a claim written more firmly than the evidence allows.
- **Your action:** rotate the QA database password. My secrets scan printed it into this conversation.

---

## 1. Did AI invent requirements?

**Fixed (checked)**
- Test case 2.4 guessed the answer to the duplicate-name question (G2). It now says the answer is undecided and is blocked by G2.
- The API pack had marked G2 as answered, based on one observation. It is open again, and the observation is recorded on its own (N8).

**Still open**
- Some expected results are vague or still guess an answer (cases 2.6, 4.5 and 6.4).
- The test data uses name lengths (99, 100, 101 characters) and error codes (409, 413, 415) that the requirement never gives.

**Good:** no unrequested features (edit, delete, export) were tested.

---

## 2. Is any SQL or code unverified?

**Fixed (checked)**
- The database safety check could be tricked: a quote inside an SQL comment hid a forbidden command. It now removes comments first and blocks more keywords. I tried it on 23 sample statements and all were handled correctly. Nothing was run on the database.

**Still open**
- The API pack says "34 of 34 pass" and "40 pass", but those runs used older code. Eight test files have changed since, and none has been re-run.
- Some API tests can pass even when the product is wrong (for example ones that only check the status code). I did not sort them by ticket, so some may belong to VGU-13152.

**Good:** only one file talks to the database, every query uses placeholders, and the SQL in documents is read-only and marked *not run*.

---

## 3. Is sensitive data exposed?

**Good:** no tokens, passwords or internal hosts in tracked files or git history. Secret files (`.env`, `.auth/`, captures) are ignored by git.

**Problem:** my scan printed one database password from your local `.env` into this conversation. The file is not in git, but treat the password as exposed.

**Still open**
- A real person's name was in the Assignee field of the VGU-13152 test-case file **(checked)**. Removed 2026-12-04.
- The internal QA address appeared in the DEF-3 report and the testing summary, and the repository is public. Removed from the files 2026-12-04 (it stays in git history).

**Not checked:** whether what was pasted into AI was cleaned first. Only the people who ran the sessions can say.

---

## 4. Are conclusions overstated?

**Fixed (checked)**
- The DEF-3 report (emoji cut off) called the database cause "confirmed" after one run. It now says "probable, not confirmed".
- The testing summary described run 5 as all the write tests. It covered only part of them, and now says so.
- The productivity report said the AI-alone tests "would have missed the defects" as fact. It now says "likely".

**Still open**
- The VGU-13152 test-case file says 38 scenarios. A recount gives 39 **(checked)**.
- The testing summary has no skipped-test counts, no section on records left on QA, and no UI row in "not tested".
- The "records left on QA" counts come from ID ranges, so they may be wrong.
- The productivity report mixes Claude's estimates with your times, and says "all 13 covered" although API-44 was never run.
- The published Day 3 artifact still has the old wording.

---

## What to do next

1. Rotate the QA database password.
2. ~~Replace the person's name in the Assignee field with a role.~~ Done 2026-12-04.
3. Fix the open items that change what a reader believes: the scenario total, the records-left counts, the summary's missing sections and the estimate labels.
4. Re-run the API tests in an approved run, since the pass claims describe older code.
5. Update the published Day 3 artifact to match the corrected wording.

---

## What this review cannot tell you

- **Anything that depends on the Jira acceptance criteria.** They are not in the repo, so those items are *not checked*.
- **Whether the tests pass.** None was run. The pack's pass claims describe runs from 2026-11-30.
- **Whether the new database check is fully safe.** It closes the one bypass found. My 23 sample statements ran outside the repo and can't be repeated from it.
- **Whether every open finding is real.** I checked only a few myself. The rest are reviewer reports, and the reviewers' full lists were not saved.
- **A per-ticket finding count.** The reviewers did not split findings by ticket.

The reviewers worked from a longer first version of the checklist (28 checks, now 14) while another session was editing some of the files, so a few findings may already be out of date.
