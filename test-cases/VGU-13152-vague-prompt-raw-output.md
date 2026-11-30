# VGU-13152 — Vague Prompt Raw Output (Unreviewed)

> ⚠️ This is the raw, unfiltered AI output from a vague prompt. It has NOT been reviewed or validated.
> Used in Day 1 Task 1B as a baseline to demonstrate the impact of poor prompting.

---

## Prompt Used

```
Generate all possible test scenarios for adding an issuer.
```

---

## Raw AI Output (11 scenarios)

1. Verify the Add Issuer button is visible on the page.
2. Verify the user can open the Add Issuer form/modal.
3. Verify the user can enter an issuer name.
4. Verify the user can upload an issuer logo.
5. Verify the form submits successfully with valid data.
6. Verify an error is shown when the issuer name is empty.
7. Verify the user can upload any image format (PNG, JPG, GIF, SVG, WebP).
8. Verify the user can edit an existing issuer after creation.
9. Verify the user can delete an issuer.
10. Verify the issuer list is updated after adding a new issuer.
11. Verify the user receives an email confirmation after creating an issuer.

---

## Annotation Summary

| Scenario | Issue | Type |
|----------|-------|------|
| 1 | No role restriction mentioned — any user? | Generic |
| 2 | No mention of modal vs page, no Figma fidelity check | Generic |
| 3 | No max length, no special character, no duplicate check | Generic |
| 4 | No format restriction, no size limit, no drag-and-drop mention | Generic |
| 5 | "Valid data" undefined — image optional or required? | Generic |
| 6 | Only covers empty name — misses whitespace, duplicate, too long | Incomplete |
| 7 | **GIF, SVG, WebP are NOT supported — only PNG and JPG** | Hallucination |
| 8 | **Edit issuer is NOT in the AC** | Hallucination |
| 9 | **Delete issuer is NOT in the AC** | Hallucination |
| 10 | "Issuer list updated" too vague — no mention of immediate appearance in filter dropdown or Add Certification modal | Generic |
| 11 | **Email confirmation is NOT in the AC** | Hallucination |

**Hallucinations: 4 of 11 (36%)** (rows 7, 8, 9, 11). *Corrected 2026-11-30: this line said "3 of 11 (27%)", but the table above marks 4.*  
**Missing from this output:** role-based access (L&D and Super Admin only), API-level role enforcement, drag-and-drop upload, 2 MB size limit, MIME type vs extension validation, duplicate name case-insensitivity, whitespace-only name, button disabled during in-flight request, network error recovery, immediate appearance in Filter by Issuer dropdown, immediate appearance in Add New Certification modal, XSS in issuer name, multiple files dragged simultaneously.
