# AI Literacy Program — Artifact Links

## Combined Artifacts (one per day, both tickets tabbed)

| Day | Artifact | URL |
|-----|----------|-----|
| Day 1 — AI Literacy | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/VFegAV1La6VpoQC9iTvUTZ |
| Day 2 — Requirement Interrogation | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/Ln9tZ88A8fmK54wJe4snvL |
| Day 3 — Test Data, API & DB | All six deliverables, tabbed: 3A test data · 3B API tests · 3C database · 3D defect · 3E summary · 3F comparison (version 2, 2026-11-30) | https://claude.ai/artifact/K8bEZfsCC6TbyAY44Hub2v |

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
