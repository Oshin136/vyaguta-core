# AI Literacy Program — Artifact Links

## Combined Artifacts (one per day, both tickets tabbed)

| Day | Artifact | URL |
|-----|----------|-----|
| Day 1 — AI Literacy | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/VFegAV1La6VpoQC9iTvUTZ |
| Day 2 — Requirement Interrogation | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/Ln9tZ88A8fmK54wJe4snvL |
| Day 3 — Test Data, API & DB | All six deliverables, tabbed: 3A test data · 3B API tests · 3C database · 3D defect · 3E summary · 3F comparison (version 2, 2026-11-30) | https://claude.ai/artifact/K8bEZfsCC6TbyAY44Hub2v |
| Day 5 — Workflows & Capstone | 5a–5g on one page: what / why / how / problems / fix / output per task; VGU-13150 capstone runs (refreshed 2026-12-04: 5f done with runs 1–11, 5g playbook drafted and not yet reviewed by QA) | https://claude.ai/artifact/9Pgv6uCudv4dBW4sGiSxpX |
| Day 6 — AI-Powered QA Utility | Failure-triage assistant, 6a–6f on one page: problem, design, test results on 7 inputs, safety S1–S10, limitations, measures (time saved not measured yet), QA defense | https://claude.ai/artifact/MJYg9x2zHmjd4v5K7abFyb |
| Day 7 — Learning Documentation | One structured report, sections 1–7 (learning journey, key learnings, practical evidence, AI vs human QA, challenges, real-world application, takeaways) plus evidence index; Claude Doc, also exported to PDF (2026-12-04) | https://claude.ai/artifact/5rmRJiXiret98cwnXVhfV2 |

---

## Key findings from analysis

- AI hallucinated edit/delete/email features that do not exist in either AC
- AI accepted GIF, SVG, WebP as valid upload formats for VGU-13152 — directly contradicts the AC
- All 9 scenario types (Happy Path, Negative, Boundary, State Transition, Permission, Concurrency, Integration, Data Integrity, Recovery) required human QA to reach full coverage
- 10 ambiguity gaps logged per ticket — none were answered by the AC

---

## Day 1 Content Summary

### VGU-13149 — Certifications Page
- **1A** Read & AC analysis (key ambiguities: Expiring Soon threshold, Validity format, pagination, PMT access)
- **1B** Vague prompt raw output (12 scenarios — 5 hallucinations, 2 duplicate pairs)
- **1C** Annotated output (Generic × 4, Hallucination × 5, Duplicate × 2 pairs, Missing × 8)
- **1D** Improved prompt + comparison table (44 scenarios vs 12; 0 hallucinations)
- **1E** Incomplete requirement analysis (issuer filter without context → AI gap + wrong assumptions)
- **1F** Submission summary (5 hallucinations, 2 duplicate pairs, 44 final scenarios)
- *Note 2026-11-30: 44 scenarios were recorded on Day 1; the test-case file has 41 today. The reason isn't recorded (miscount, or rows changed in later reviews).*

### VGU-13152 — Add New Issuer
- **1A** Read & AC analysis (key ambiguities: max name length, duplicate case-sensitivity, no-logo fallback)
- **1B** Vague prompt raw output (11 scenarios — 4 hallucinations, 2 duplicate groups)
- **1C** Annotated output (Generic × 4, Hallucination × 4, Duplicate × 2 groups, Missing × 9)
- **1D** Improved prompt + comparison table (38 scenarios vs 11; 0 hallucinations)
- **1E** Incomplete requirement analysis (upload without format context → AI accepted wrong formats)
- **1F** Submission summary (4 hallucinations, 2 duplicate groups, 38 final scenarios)
- *Note 2026-11-30: 1F said 5 hallucinations; the annotation table (1C) marks 4, so 1F is corrected. 38 scenarios were recorded on Day 1; the test-case file has 39 today. The reason isn't recorded.*

---

## Day 2 Content Summary

### VGU-13149 — Certifications Page
- **2A** 10 ambiguity questions (Holders/expired, Expiring threshold, Validity format, pagination, +N search scope, filter logic, PMT role, API error state, issuer refresh, combined filter)
- **2B** AI gap analysis (AI found 5 valid questions; missed 5 — Holders, +N scope, PMT, API error, cross-ticket dep)
- **2C** Risk register — 11 risks: 3×P0, 5×P1, 3×P2 (includes 3 dependency risks)
- **2D** Scenario matrix — 21 scenarios prioritized across Access, UI, Security, Search, Filter, Counter, Dependency
- **2E** Manual vs AI comparison (AI alone: 42% hallucination rate, 0 dependency/security tests)
- **2F** Submission summary (10 gaps, 11 risks, 5 AI gaps caught by human)

### VGU-13152 — Add New Issuer
- **2A** 10 ambiguity questions (max name length, case-sensitivity, no-logo fallback, error message wording, validation timing, multi-file drag, replace file, partial failure rollback, real-time mechanism, session caching)
- **2B** AI gap analysis (AI found 5 valid questions; missed 6 — case-sensitivity, max length, fallback, error text, partial failure, session caching)
- **2C** Risk register — 12 risks: 5×P0, 5×P1, 2×P2 (includes 5 dependency risks)
- **2D** Scenario matrix — 24 scenarios prioritized across Access, Validation, Security, Upload, Edge Case, Dependency
- **2E** Manual vs AI comparison (upload is highest-risk area: AI accepted wrong formats)
- **2F** Submission summary (10 gaps, 12 risks, 6 AI gaps caught by human)

---

## Files

| Ticket | Feature | File |
|--------|---------|------|
| VGU-13149 | Certifications Page | `test-cases/VGU-13149-certifications-page.md` (41 scenarios today; 44 recorded on Day 1) |
| VGU-13149 | vague raw output | `test-cases/VGU-13149-vague-prompt-raw-output.md` |
| VGU-13149 | test-data matrix | `test-data/VGU-13149-test-data-matrix.md` |
| VGU-13152 | Add New Issuer | `test-cases/VGU-13152-add-new-issuer.md` (39 scenarios today; 38 recorded on Day 1) |
| VGU-13152 | vague raw output | `test-cases/VGU-13152-vague-prompt-raw-output.md` |
| VGU-13152 | test-data matrix | `test-data/VGU-13152-test-data-matrix.md` |
| VGU-13148 | Certifications API test pack | `api-test-packs/VGU-13148-certifications-api-test-pack.md` (71 API tests, 1 DB test) |
| VGU-13148 | Certifications DB schema notes | `db-schema/VGU-13148-certifications-db-schema.md` |
| VGU-13152 | Day 3 · 3d structured defect: DEF-3 full report | `defects/VGU-13152-issuer-name-emoji-truncated-defect.md` |
| VGU-13148 | Day 3 · 3e testing summary / handover | `reports/VGU-13148-certifications-testing-summary.md` |
| VGU-13152 | Day 3 · 3f productivity comparison (times are Claude's labelled estimates) | `reports/VGU-13152-add-new-issuer-productivity-comparison.md` |
| — | Day 5 · 5a Workflow 1: Requirement to Test (generic, any ticket; built from Days 1–2) | `workflows/requirement-to-test-workflow.md` |
| — | Day 5 · 5b Workflow 2: Defect Investigation (generic; built from the Day 3 DEF-3 investigation) | `workflows/defect-investigation-workflow.md` |
| — | Day 5 · 5c Workflow 3: Test Automation — scenario → AI draft → code review → execution → debug → PR (generic; built from the Day 3 API automation, runs 1–8; UI steps not tried yet) | `workflows/test-automation-workflow.md` |
| — | Day 5 · 5d Reusable prompt library: requirement review, API testing (test design + run failures), bug report improvement, log analysis, RCA, test-data generation, code review, test summary (none run exactly as written yet) | `prompts/prompt-library.md` |
| — | Day 5 · 5e governance / hallucination checklist (four areas: invented requirements, unverified SQL / code, exposed sensitive data, overstated root cause) | `templates/governance-checklist-template.md` |
| VGU-13152 | Day 5 · 5e governance review of the VGU-13152 (Add New Issuer) deliverables; the first review covered all three tickets and found 84 findings (8 must-fix, all fixed), but no per-ticket count was kept | `reports/VGU-13148-certifications-governance-review.md` (short, by checklist area) |
| — | Day 6 · failure-triage assistant (6a–6f): design note with problem, design, test results on 7 inputs, privacy / safety checks S1–S10, limitations L1–L10, submission and demo. Time saved for a person not measured yet | `utilities/failure-triage-design-note.md` |
| — | Day 6 · the utility: stage A script (`pnpm triage`) and stage B slash command (`/triage-failures`) | `scripts/triage-failures.mts`, `.claude/commands/triage-failures.md` |
| — | Day 6 · example inputs and outputs (2 made-up input reports, packets of 2 real runs — E6 trimmed — and the AI tables in the README) | `utilities/failure-triage-examples/` |
| — | Day 5 · test-writing rules used by Workflow 3: API (20 rules; also DB tests) and UI (20 rules; no UI tests exist yet, examples are sketches), both generic, with this project's details in `CLAUDE.md` § Test Environment | `.claude/rules/api-tests.md`, `.claude/rules/ui-tests.md` |
