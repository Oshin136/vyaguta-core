---
paths:
  - "reports/**"
---

# Reports (`reports/`)

Also applies: `.claude/rules/evidence.md` (sourcing, labels, no estimated figures).

## Testing summary / handover (`…-testing-summary.md`)
- **Headline first:** what passed, what failed (and whether each failure is a defect or a test problem), and what wasn't tested, in three or four lines.
- **A status table**, with a source for every row.
- **The defects found,** with severity and where they're recorded.
- **What wasn't tested, and why.**
- **The open questions that block tests,** and the most important ones to answer first.
- **Side effects on shared environments** (e.g. records left on QA).
- **Next steps,** in priority order.
- **A "Claims this summary does not make" section:** tempting conclusions the evidence doesn't support, each with the reason.
- **No combined pass rate** across runs that covered different subsets of tests.

## Productivity comparison (`…-productivity-comparison.md`)
- **One feature,** compared across: AI alone, AI-assisted (prompt plus human review) and manual.
- **Speed:** two columns per deliverable, *Manual* and *AI-assisted*. The AI-assisted figure always includes reviewing and fixing, because unreviewed AI output isn't a finished deliverable. The times come from the user, or are Claude's labelled estimates if the user asks (see `evidence.md`). A *time saved* range is worst case to best case.
- **Accuracy, coverage, quality and rework** are measured from repo files, each with its source.
- **Conclusions about time saved** are written only after the time figures are in.
- **A "Limits" section:** for example, no manual-only baseline, self-reported times, one feature only.

## Governance review (`…-governance-review.md`)
- **Method named:** the checklist used (`templates/governance-checklist-template.md`) and the scope: which deliverables, which published pages.
- **Headline first:** the finding counts by rank, how many are fixed, and the worst problems, in a few lines.
- **A table per checklist area** with its result and its worst finding.
- **What passed,** each item with its source: a review that lists only problems can't be told from one that checked nothing.
- **Fixed findings:** what was wrong, where, the fix, and who or what verified it. A finding fixed without checking the file first isn't listed as fixed.
- **Open findings,** ranked, each with its location.
- **Say which findings the author checked** and which are only a reviewer's report. Reviewer output is model output.
- **A sensitive-data section.** Never print a secret's value; name the file and the kind of secret.
- **What wasn't checked, and why,** next steps in priority order, a "Claims this report does not make" section, and a Limits section.

## A new kind of report
Add its name to the Reports row in the root `CLAUDE.md` Files table, then add a section here listing what it must contain.
