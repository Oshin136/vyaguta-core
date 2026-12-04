---
paths:
  - "test-data/**"
  - "api-test-packs/**"
  - "tests/api-test/**"
  - "tests/db-test/**"
---

# Traceability: matrix ↔ API test pack ↔ tests/api-test

- The link lives only in the API test pack: each API test's **Source** column names the matrix rows its data comes from (`VGU-13152 TD-15`). The matrices have no API column.
- **When you change one side, change the other in the same task:** a renumbered or deleted matrix row → update every Source that names it; a changed value in a row an API test uses → update that test's expected result in the pack and its spec (find them by searching the pack's Source column for the row ID); a new or removed API test → update its Source and `tests/api-test/`.
- **What `pnpm trace` checks** (`scripts/check-traceability.mts`), errors unless marked:
  - every pack file is named `VGU-{ticket}-{feature-name}-api-test-pack.md`;
  - matrices are in `test-data/` and packs in `api-test-packs/`, nowhere else;
  - each `API-nn` / `DB-nn` is defined only once across all packs;
  - every matrix row a pack's Source names exists (catches deleted or renumbered rows);
  - every `API-nn` / `DB-nn` used in `tests/api-test/` or `tests/db-test/` exists in a pack;
  - every pack ID appears in `tests/api-test/` or `tests/db-test/`, as a test or `fixme` (warning only).
- **Not checked:** a changed value inside a matrix row. When you change one, find its tests yourself (search the pack's Source column).
- **When it runs:** after every Claude edit to a matrix, a pack, or a `.ts` file in `tests/api-test/` or `tests/db-test/` (Claude Code hook: `.claude/settings.json` → `scripts/trace-hook.mjs`), and before a commit that stages one of those files (git pre-commit hook). The pre-commit hook lives in `.git/hooks/`, which git doesn't share: it exists only in this clone, so other clones aren't protected.
