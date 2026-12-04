---
description: Run Workflow 1 (Requirement to Test) on a ticket, one step at a time
argument-hint: <VGU-ticket> [step number]
---

Run Workflow 1 — Requirement to Test — for: $ARGUMENTS

1. Read `workflows/requirement-to-test-workflow.md` and `CLAUDE.md` (roles and test-scenario rules 1–9).
2. The first word is the ticket. If a step number follows, do only that step; otherwise start at step 1 (or the next unfinished step if `test-cases/VGU-{ticket}-*.md` already exists).
3. For the step, use its Do / Check / Output / Done-when and its prompt fold-out (or the matching prompt in `prompts/prompt-library.md`). Don't skip or merge steps.
4. If the AC isn't in the conversation, ask for it. Never invent requirements; log gaps as `Gn`.
5. Steps the workflow gives to QA (rating risks, QA review, approval) are the user's: present the draft, then stop and wait. Never mark them done yourself.
6. Name files and IDs as `CLAUDE.md` and `.claude/rules/ids.md` say. Don't query the database or turn on write switches.
7. End by saying which step is done, what file changed, and which step is next.
