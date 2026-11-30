---
paths:
  - "test-data/**"
  - "templates/test-data-matrix-template.md"
---

# Rules for Test-Data Matrices

When a matrix is needed: rule 9 in the root `CLAUDE.md`. How to build one: copy `templates/test-data-matrix-template.md` and follow the rules in its comments. The essentials:

- **Test cases first.** The matrix references the test cases' gap IDs (G…) and adds only data-level questions (D…). Requirement questions go in the test-case file.
- **Never invent a limit.** If the AC doesn't state a max length, size or threshold, use a working assumption that cites a G/D ID.
- **Every row has a TC Ref,** and every question has a row that tests it.
- **Markdown only** unless something consumes another format. One copy of the data.
- **Review step before finishing:** list every input type in this ticket that the reference matrices don't have, and check that each is covered. If the template has no rule for that type, add one to the template.
- Reference examples: `test-data/VGU-13152-test-data-matrix.md` (form, upload), `test-data/VGU-13149-test-data-matrix.md` (search, filter, dates, counts).

Matrix rows are linked to API tests: see `.claude/rules/traceability.md`. IDs (`TD-nn`, `D1`, `C1`, `U1`) and formula variables: `.claude/rules/ids.md`.
