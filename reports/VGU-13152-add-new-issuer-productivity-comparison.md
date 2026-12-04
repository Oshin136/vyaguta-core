# VGU-13152 — Add New Issuer: Manual vs AI-Assisted

**Feature:** Add New Issuer (VGU-13152), and its API E3 `POST /api/core/certification-issuers`. **As of:** 2026-11-30.
**Manual** = QA working without AI. **AI-assisted** = a structured prompt, then human review and fixing (how the final deliverables were made).

## 1. Speed

**U** = the user's estimate · **C** = Claude's estimate, made at the user's request. **No time was measured.**

| Deliverable | Manual | AI-assisted | Time saved |
|---|---|---|---|
| Test scenarios (39) | 2 – 3 h **U** | 1 – 1.75 h **C** | 15 min – 2 h |
| Ambiguity questions (10) | 1 – 1.5 h **C** | 40 – 55 min **C** | 5 – 50 min |
| Test-data matrix (46 rows) | 3 – 4 h **C** | 1.25 – 1.75 h **C** | 1.25 – 2.75 h |
| E3 API tests (20, designed and automated) | 7 – 8 h **U** | 4 – 5 h **C** | 2 – 4 h |
| Defect report (DEF-3) | ~30 min **U** | 25 – 40 min **C** | −10 to +5 min |
| **Total** | **13.5 – 17 h** | **7.3 – 10.1 h** | **3.4 – 9.7 h (25 – 57 % less)** |

Ranges are worst case to best case. AI-assisted time includes reviewing and fixing, because unreviewed AI output isn't usable (§2).

## 2. Accuracy, coverage, quality, rework

Measured from repo files. AI alone = the vague-prompt output.

| Measure | AI alone | AI-assisted | Source |
|---|---|---|---|
| **Accuracy:** hallucinated scenarios | **4 of 11 (36 %)**: GIF / SVG / WebP accepted, edit, delete, email | 0 recorded | `test-cases/VGU-13152-vague-prompt-raw-output.md`; `artifacts.md` 1D |
| **Coverage:** required checks (roles, drag-and-drop, 2 MB, MIME, duplicates, XSS …) | 13 missing | All 13 covered (12 test cases, plus API-44, API-45) | Raw output; `test-cases/VGU-13152-add-new-issuer.md`; API pack §3.3 |
| **Coverage:** ambiguity questions | 5 found, 6 missed | 10 logged | `artifacts.md` 2B |
| **Quality:** real defects found on QA | Likely 0 – 1 (likely, not tested): no size, Unicode or read-back test; DEF-1 only by chance | **3**: DEF-1, DEF-2, DEF-3 | API pack §6.3 |
| **Rework** | 11 of 11 scenarios needed fixing | 2 automated tests fixed after run 4 | Raw output; API pack §7 |

The worst AI error: accepting GIF, SVG and WebP. A test suite built on it would have **passed a defect**.

*Counts are from the files as of 2026-11-30. The raw output's summary line was corrected from "3 of 11" to 4 that day; `artifacts.md` notes the 38 vs 39 scenario count.*

## 3. Conclusions

- **Speed (estimated):** AI-assisted work saved an estimated **3.4 – 9.7 h, about 25 – 57 %**. Most of it comes from the API tests and the test-data matrix: large, repetitive work.
- **The defect report shows no clear saving.** Checking every claim against the evidence takes about as long as writing it.
- **AI alone isn't usable without review.** 36 % of its scenarios were hallucinations, and it would likely have missed most of the defects (likely, not tested).
- **Review is where the value comes from:** no recorded hallucinations, all 13 missed checks covered, 3 real defects found.

## 4. Limits

- No time was measured. The AI-assisted times are all Claude's estimates.
- There is no manual-only baseline, so manual accuracy can't be measured.
- One feature only, and API level only: the UI hasn't been tested.
