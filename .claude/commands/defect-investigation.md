---
description: Run Workflow 2 (Defect Investigation) on a failing test or suspected defect
argument-hint: <VGU-ticket or test ID> [step number]
---

Run Workflow 2 — Defect Investigation — for: $ARGUMENTS

1. Read `workflows/defect-investigation-workflow.md`, `.claude/rules/defects.md` and `.claude/rules/evidence.md`.
2. The first word is the ticket or test ID. If a step number follows, do only that step; otherwise start at step 1 (failure triage).
3. For the step, use its Do / Check / Output / Done-when and its prompt fold-out (or the matching prompt in `prompts/prompt-library.md`).
4. Evidence items are `EV1…`, hypotheses `H1…`; a cause is "confirmed" only if it passes the workflow's root-cause test, otherwise "probable, not confirmed" with the check that would confirm it.
5. Validation (step 4) and raising the bug (step 7) are QA's: present the draft, then stop for the user. Don't run database queries or write switches without the user's explicit OK.
6. If the failure turns out not to be a defect, follow "Not a defect after all" in the workflow and say so.
7. End by saying which step is done, what file changed, and which step is next.
