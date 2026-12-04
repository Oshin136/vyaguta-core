---
description: Run Workflow 3 (Test Automation) for a ticket, one step at a time
argument-hint: <VGU-ticket> [step number]
---

Run Workflow 3 — Test Automation — for: $ARGUMENTS

1. Read `workflows/test-automation-workflow.md`, `CLAUDE.md` (Test Environment, Database Rules) and `.claude/rules/api-tests.md` (also `db-tests.md` / `ui-tests.md` for those levels).
2. The first word is the ticket. If a step number follows, do only that step; otherwise start at step 1.
3. For the step, use its Do / Check / Output / Done-when and its prompt fold-out (or the matching prompt in `prompts/prompt-library.md`).
4. Run only read-only commands (`pnpm typecheck`, `pnpm trace`, `pnpm test:api:list`, `pnpm test:api`). Before `API_WRITE=1`, `DB_CHECKS=1` or any database query, show what will run and wait for the user's explicit OK.
5. Code review (step 3) and verdicts on failures (step 5) are QA's: present findings, then stop for the user.
6. Record runs and failures as they happened. Never claim a pass without a run.
7. End by saying which step is done, what changed, and which step is next.
