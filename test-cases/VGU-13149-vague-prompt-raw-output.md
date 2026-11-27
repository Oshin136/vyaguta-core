# VGU-13149 — Vague Prompt Raw Output (Unreviewed)

> ⚠️ This is the raw, unfiltered AI output from a vague prompt. It has NOT been reviewed or validated.
> Used in Day 1 Task 1B as a baseline to demonstrate the impact of poor prompting.

---

## Prompt Used

```
Generate all possible test scenarios for certifications.
```

---

## Raw AI Output (12 scenarios)

1. Verify that the certifications page loads successfully.
2. Verify the user can view a list of certifications.
3. Verify the user can search for a certification by name.
4. Verify the user can filter certifications.
5. Verify the certifications list displays relevant information.
6. Verify the user can sort certifications alphabetically.
7. Verify the user can export certifications to CSV or PDF.
8. Verify the user can delete a certification.
9. Verify pagination works correctly on the certifications page.
10. Verify the user can add a new certification from this page.
11. Verify the certifications page is mobile responsive.
12. Verify notifications are sent when a certification expires.

---

## Annotation Summary

| Scenario | Issue | Type |
|----------|-------|------|
| 1 | No role check, no definition of "successful load" | Generic |
| 2 | No columns specified, no role distinction | Generic |
| 3 | No tag search, no case-insensitivity, no count update | Generic |
| 4 | Filter not specified — single or multi-select? By what? | Generic |
| 5 | "Relevant information" undefined | Generic |
| 6 | **Sorting is NOT in the AC** | Hallucination |
| 7 | **Export to CSV/PDF is NOT in the AC** | Hallucination |
| 8 | **Delete is NOT in the AC — read-only page** | Hallucination |
| 9 | Pagination not mentioned in AC | Assumption |
| 10 | **Add certification from this page is a separate ticket** | Hallucination |
| 11 | Mobile responsiveness not in AC scope | Out of scope |
| 12 | **Notifications not in AC at all** | Hallucination |

**Hallucinations: 5 of 12 (42%)**  
**Missing from this output:** role-based access, +N tag overflow badge, multi-select issuer filter with internal search, combined search + filter, loading skeleton, empty state, "Showing X of X" counter, XSS/special character inputs.
