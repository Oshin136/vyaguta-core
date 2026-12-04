---
paths:
  - "defects/**"
---

# Defect Reports (`defects/`)

Also applies: `.claude/rules/evidence.md` (sourcing, labels, no estimated figures).

**Required fields:**

| Field | Rule |
|---|---|
| Title | `[{feature}][{layer, if known}] {what happens} {where}`: says what is wrong, not just "X broken" |
| ID | `DEF-n` from the API test pack once confirmed; the pack's row links to the report |
| Ticket, endpoints, environment, date found | As recorded |
| Status | Open / Needs info / Fixed / Closed. Say whether it's in Jira |
| Severity | Justified by the impact in one line. Priority is left to triage |
| Preconditions | Role, data and setup needed |
| Steps to reproduce | Numbered, exact values (request body, field values), with nothing left to guess |
| Expected result | With its source (AC, test case, open question). If the AC doesn't decide it, name the gap ID and list the acceptable outcomes |
| Actual result | What was observed, with record IDs |
| Evidence | Where each piece is, plus a "Not captured" line for what's missing |
| Impact | Split into confirmed / likely, not tested / not checked |
| Probable layer | Per layer (UI, API, database, configuration): its finding and the basis for it. The exact mechanism stays *not confirmed* until a test shows it |
| Retest | How to check the fix, including related areas not checked yet |

Optional:
- **Ruled out:** each hypothesis (`H1` …) that a check disproved, with the check, so nobody repeats it.
- **Test gap:** whether any test passed while the bug existed, why existing tests missed it, and which test catches it now (or why none can yet).
- "Possible fixes (for the team to decide)". A suggestion only, never presented as the cause.

How to investigate a failure before writing the report: `workflows/defect-investigation-workflow.md`. Evidence items are numbered `EV1` … in the report's Evidence section.
