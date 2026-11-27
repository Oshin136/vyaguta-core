# Vyaguta-core — Project Rules for Claude

## Project Context

**Product:** Vyaguta HRIS (LF Technology)  
**Domain:** Human Resource Information System  
**Primary QA focus:** Learning & Development (L&D) module — Certifications feature set

---

## Tech Stack

| Layer | Detail |
|-------|--------|
| **Language** | TypeScript |
| **E2E testing** | Playwright |
| **Unit testing** | Vitest |
| **Package manager** | pnpm — never use npm or yarn |
| **Node version** | 24.x (runtime: v24.13.0) |

> Always use `pnpm` for any install, run, or script commands. Never suggest `npm install` or `yarn`.

---

## Role Definitions

These roles apply across all Vyaguta modules. Always use these when generating test scenarios, risk registers, or access control checks.

### Super Admin
- Full access to all modules and features
- Can perform all CRUD operations across the system
- Always include as a positive access test

### L&D (Learning & Development)
- Access to: L&D module, Certifications page, Add New Issuer, Add New Certification
- Cannot access: HR, Payroll, or other non-L&D modules (unless explicitly stated)
- Always include as a positive access test for L&D features

### Employee
- No access to L&D Certifications features (unless AC states otherwise)
- Always include as a negative access test

---

## Rules for Generating Test Scenarios

When asked to generate test scenarios for any Vyaguta feature, always:

1. **Role-based access is mandatory** — Every feature must have:
   - Positive test: authorized roles can access (L&D, Super Admin or as specified)
   - Negative test: unauthorized roles cannot access via UI
   - Negative test: unauthorized roles cannot bypass via direct URL or API call

2. **Never assume CRUD** — Only include Create, Read, Update, Delete scenarios if the AC explicitly mentions them. A view page has no edit, delete, add, or export unless stated.

3. **Never assume these features exist unless in AC:**
   - Sorting / column ordering
   - Export to CSV / PDF
   - Email or push notifications
   - Pagination (unless mentioned)
   - Edit or delete of any entity
   - Mobile responsiveness testing

4. **Always cover these for any form/modal:**
   - Empty required field
   - Whitespace-only input
   - Duplicate entry (and note if case-sensitivity is undefined)
   - Max character/size boundary (exact boundary value)
   - Submit button disabled while API call is in-flight
   - Network failure — form data must be preserved, modal stays open
   - XSS attempt in text inputs

5. **Always cover these for any file upload:**
   - Valid formats via click AND drag-and-drop (separately)
   - Exact size boundary (e.g. exactly 2 MB accepted, 2.01 MB rejected)
   - Invalid format rejection
   - MIME type bypass test (file renamed to bypass extension check)
   - Multiple files dragged simultaneously
   - Replace uploaded file before submit

6. **Always flag ambiguities** — If the AC is silent on something testable, note it as a gap rather than assuming. Common gaps to watch for:
   - Error message text not specified
   - Validation timing (on blur vs on submit)
   - Fallback/placeholder for optional fields (e.g. no logo uploaded)
   - "Immediately available" with no mechanism described

7. **Integration dependencies** — Always check if a feature has downstream effects on other modules or components and include cross-feature tests.

---

## Test Case File Conventions

- Save test cases in: `test-cases/`
- Naming: `VGU-{ticket-number}-{short-description}.md`
- Vague prompt raw output: `VGU-{ticket-number}-vague-prompt-raw-output.md`
- Reviewed/improved output: `VGU-{ticket-number}-{feature-name}.md`

---

## Completed Test Case Analysis (AI Literacy Program)

Tickets analysed, test cases written, and artifacts published as part of the 7-day AI Literacy & Adoption program.

| Ticket | Feature | Test Cases | Vague Prompt Raw Output |
|--------|---------|------------|------------------------|
| VGU-13149 | Certifications Page | `test-cases/VGU-13149-certifications-page.md` (44 scenarios) | `test-cases/VGU-13149-vague-prompt-raw-output.md` |
| VGU-13152 | Add New Issuer | `test-cases/VGU-13152-add-new-issuer.md` (38 scenarios) | `test-cases/VGU-13152-vague-prompt-raw-output.md` |

### Published Artifacts

| Day | Content | URL |
|-----|---------|-----|
| Day 1 — AI Literacy | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/VFegAV1La6VpoQC9iTvUTZ |
| Day 2 — Requirement Interrogation | VGU-13149 & VGU-13152 (tabbed) | https://claude.ai/artifact/Ln9tZ88A8fmK54wJe4snvL |

### Key findings from analysis

- AI hallucinated edit/delete/email features that do not exist in either AC
- AI accepted GIF, SVG, WebP as valid upload formats for VGU-13152 — directly contradicts the AC
- All 9 scenario types (Happy Path, Negative, Boundary, State Transition, Permission, Concurrency, Integration, Data Integrity, Recovery) required human QA to reach full coverage
- 10 ambiguity gaps logged per ticket — none were answered by the AC

---

## What NOT to Do

- Do not add scenarios for features not in the AC
- Do not mark PMT role tests as confirmed until AC clarifies access
- Do not write expected results with vague language like "data is correct" or "list is updated" — be specific about where and what
