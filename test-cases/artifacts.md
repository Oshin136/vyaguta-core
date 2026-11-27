# AI Literacy Program — Artifact Links

## Combined Artifacts (one per day, both tickets tabbed)

| Day | Artifact | URL |
|-----|----------|-----|
| Day 1 — AI Literacy | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/VFegAV1La6VpoQC9iTvUTZ |
| Day 2 — Requirement Interrogation | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/Ln9tZ88A8fmK54wJe4snvL |

---

## Day 1 Content Summary

### VGU-13149 — Certifications Page
- **1A** Read & AC analysis (key ambiguities: Expiring Soon threshold, Validity format, pagination, PMT access)
- **1B** Vague prompt raw output (12 scenarios — 5 hallucinations, 2 duplicate pairs)
- **1C** Annotated output (Generic × 4, Hallucination × 5, Duplicate × 2 pairs, Missing × 8)
- **1D** Improved prompt + comparison table (44 scenarios vs 12; 0 hallucinations)
- **1E** Incomplete requirement analysis (issuer filter without context → AI gap + wrong assumptions)
- **1F** Submission summary (5 hallucinations, 2 duplicate pairs, 44 final scenarios)

### VGU-13152 — Add New Issuer
- **1A** Read & AC analysis (key ambiguities: max name length, duplicate case-sensitivity, no-logo fallback)
- **1B** Vague prompt raw output (11 scenarios — 4 hallucinations, 2 duplicate groups)
- **1C** Annotated output (Generic × 4, Hallucination × 4, Duplicate × 2 groups, Missing × 9)
- **1D** Improved prompt + comparison table (38 scenarios vs 11; 0 hallucinations)
- **1E** Incomplete requirement analysis (upload without format context → AI accepted wrong formats)
- **1F** Submission summary (5 hallucinations, 2 duplicate groups, 38 final scenarios)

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

## Test Case Files

| Ticket | File |
|--------|------|
| VGU-13149 | `test-cases/VGU-13149-certifications-page.md` |
| VGU-13149 vague raw | `test-cases/VGU-13149-vague-prompt-raw-output.md` |
| VGU-13152 | `test-cases/VGU-13152-add-new-issuer.md` |
| VGU-13152 vague raw | `test-cases/VGU-13152-vague-prompt-raw-output.md` |
