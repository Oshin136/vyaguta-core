# VGU-13149 — Certifications Page Test Scenarios

**Ticket:** VGU-13149  
**Summary:** As an L&D user, I want to view, search, and filter all certifications on the Certifications page so that I can track company-wide credential metrics.  
**Status:** TO DO | **Priority:** Medium | **Assignee:** Developer (name removed)

---

## 1. Role-Based Access Control

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 1.1 | L&D user can access Certifications page | Log in as L&D user → Navigate to Learning & Development → Certifications | Page loads successfully |
| 1.2 | Super Admin can access Certifications page | Log in as Super Admin → Navigate to L&D → Certifications | Page loads successfully |
| 1.3 | Non-authorized role cannot access page | Log in as a regular employee/manager → Attempt to navigate to L&D → Certifications | Page is not accessible (hidden from nav vs 403: blocked by G13) |
| 1.4 | Direct URL access by unauthorized user | Log in as unauthorized role → Paste the Certifications page URL directly | No certification data is shown (redirect vs error page: blocked by G13) |

---

## 2. Table Display & UI

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 2.1 | All required columns are visible | Load Certifications page as L&D user | Columns present: Certificate, Tags, Validity, Holders, Expiring Soon, Overdue |
| 2.2 | Tags with overflow show +N badge | Load a certification with more tags than fit inline | Visible tags shown; remaining count shown as +N badge (how many tags show inline: blocked by G7) |
| 2.3 | Tags within limit show no overflow badge | Load a certification with few tags | All tags shown inline, no +N badge |
| 2.4 | Holders, Expiring Soon, Overdue show correct counts | Verify counts against backend data | Counts match the actual number of users in each status |

---

## 3. Loading State

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 3.1 | Skeleton shown during initial data fetch | Load the page on a slow/throttled network | Loading skeleton displayed in place of table rows until data loads |
| 3.2 | Skeleton shown when search/filter triggers re-fetch | Apply a search term or filter | A loading indicator is shown while results are fetching (skeleton vs inline loader, and whether search re-fetches at all: blocked by G5) |

---

## 4. Empty State

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 4.1 | Empty state when no certifications exist | Load page with no certifications in the system | Empty state UI shown (not a blank or broken table) |
| 4.2 | Empty state when search matches nothing | Search for a term that matches no certificate or tag | Empty state shown; "Showing 0 of X" count updates accordingly |
| 4.3 | Empty state when filter matches nothing | Select an issuer with no certifications | Empty state shown with updated count |

---

## 5. Search Functionality

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 5.1 | Search by exact Certificate Name | Type an exact certificate name in the search bar | Only matching certificates shown |
| 5.2 | Search by partial Certificate Name | Type a partial name | All certificates whose names contain the substring are shown |
| 5.3 | Search by Tag | Type a tag value in the search bar | Certificates with a matching tag are shown |
| 5.4 | Search is case-insensitive | Search with uppercase/lowercase mix | Returns results regardless of case |
| 5.5 | Clearing search restores full list | Type a search term → Clear the input | Full list restored, count resets |
| 5.6 | Search updates "Showing X of X" count | Type a search term | Count above the table updates to reflect filtered results |

---

## 6. Filter by Issuer

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 6.1 | Issuer dropdown opens on click | Click the "Filter by Issuer" dropdown | Dropdown opens with a search field (placeholder: "Search issuer") and list of issuers |
| 6.2 | Search within issuer dropdown | Type in "Search issuer" field | Issuer list filters dynamically to matching entries |
| 6.3 | Single issuer selection | Select one issuer | Table filters to show only certifications from that issuer |
| 6.4 | Multi-select issuers | Select two or more issuers | Table shows certifications from any of the selected issuers (OR logic: blocked by G11) |
| 6.5 | Deselecting all issuers clears filter | Select issuer(s) → Deselect all | Full unfiltered list is restored |
| 6.6 | Issuer filter combined with search | Select an issuer and type a search term | Only records matching both conditions shown (AND logic: blocked by G11) |
| 6.7 | Filter updates "Showing X of X" count | Apply an issuer filter | Count above table updates correctly |

---

## 7. "Showing X of X" Count

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 7.1 | Shows total when no filters active | Load page with no search or filter | Displays "Showing N of N" where N = total certifications |
| 7.2 | Shows filtered count when search active | Apply a search term | First number reflects filtered count, second reflects total |
| 7.3 | Shows 0 on no match | Search/filter yields no results | Displays "Showing 0 of N" |

---

## 8. Edge Cases

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 8.1 | Very long certificate name | View a certification with a very long name | Layout does not break (truncate vs wrap: blocked by G10) |
| 8.2 | Certification with no tags | View a certification with zero tags | No +N badge (empty cell vs dash: blocked by G18; whether such a certification can exist: blocked by G21) |
| 8.3 | Certification with no validity period | View a certification with no validity set | Validity column shows an empty indicator (which one: blocked by G9) |
| 8.4 | Search with special characters | Type %, ', `<script>` in search | Input sanitized; no crash, XSS, or error |
| 8.5 | Session expiry on the page | Leave the page open until session expires → Interact | No data is loaded with the expired session (session error vs redirect to login: blocked by G16) |

---

## 9. Integration / Dependency Tests

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 9.1 | New issuer (created via VGU-13152) appears in Filter by Issuer dropdown immediately | Create a new issuer → Return to Certifications page → Open Filter by Issuer | Newly created issuer is present without page refresh (blocked by G14) |
| 9.2 | New issuer appears in Add New Certification modal issuer selector | Create a new issuer → Open Add New Certification modal | New issuer is listed in the issuer dropdown inside the modal |
| 9.3 | User linked to certification via DB → certification appears on user's profile | Link a user to a certification via database/admin → Navigate to that user's profile page | The certification is visible under the user's profile certifications section |
| 9.4 | User unlinked from certification → removed from user's profile | Remove user–certification link via DB/admin → Check user's profile | Certification no longer appears on the user's profile |
| 9.5 | Multiple users linked to same certification → all reflected in Holders count | Link 3 users to a certification → Check Holders count on Certifications page | Holders count shows 3 |
| 9.6 | Expiring certification linked to user → reflected in Expiring Soon count | Link a user to a certification expiring within the threshold window → Check page | Expiring Soon count increases by 1 (threshold window: blocked by G1) |
| 9.7 | Overdue certification linked to user → reflected in Overdue count | Link a user to an expired certification → Check page | Overdue count increments correctly |

---

## 10. Open Questions / Gaps

The AC is silent on these points. A test case marked "blocked by Gn" can't be passed or failed until Gn is answered.

| ID | Question | Why it matters | Affected test cases | Status |
|----|----------|----------------|---------------------|--------|
| G1 | What is the Expiring Soon threshold? Is it counted in days or calendar months, and is the last day included? | Without it, no expiry date can be placed on either side of the boundary | 2.4, 9.6 | Open |
| G2 | Is a certification that expires **today** counted as Expiring Soon or Overdue? | The same holder could be counted in either column | 2.4, 9.6, 9.7 | Open |
| G3 | How are Holders counted: distinct users only? Are deactivated or resigned employees included? Do expired holders count? (observed on QA: they are left out of Holders and counted under Overdue; not confirmed) | A user linked twice, or a former employee, changes the count | 2.4, 9.5, 9.7 | Open — schema hint: VGU-13148 SC5 (same employee can hold a certification twice), SQ5 |
| G4 | How does search match: contains or starts-with? Accent-insensitive? Are leading/trailing spaces trimmed, and what does a whitespace-only search do? Does the same apply to "Search issuer"? Is there a minimum length? (The API ignores one-character searches and returns everything — observed on QA, 2026-11-30.) | 5.2 says "contain", but the rest is undefined | 5.2, 5.4, 5.5, 6.2 | Open |
| G5 | When does search run (as you type, after a pause, on Enter), and does it re-fetch from the server or filter in the browser? Which loading indicator is shown? | 3.2 can't be tested if search never re-fetches | 3.2, 5.1 – 5.6 | Open |
| G6 | Is there a maximum length for the search input? | Very long input can't be checked against a limit | 8.4 | Open |
| G7 | How many tags show inline before the +N badge? Fixed number or based on column width? | 2.2 and 2.3 need the cut-off | 2.2, 2.3 | Open |
| G8 | What do the empty states look like and say (no certifications, no search match, no filter match, no issuer match in the dropdown)? | "Empty state shown" has nothing to compare against | 4.1 – 4.3, 6.2 | Open |
| G9 | What format does the Validity column use, and what shows when there is none? (VGU-13151: Validity is entered as a number of months; blank = no expiration. The display format is still undefined.) | 8.3 can't be passed or failed | 2.1, 8.3 | Open |
| G10 | Is a long certificate name truncated or wrapped? Is the full name shown on hover? | 8.1 can't be passed or failed | 8.1 | Open |
| G11 | Confirm the filter logic: several issuers = OR; issuer + search = AND | 6.4 and 6.6 state a logic that isn't in the AC | 6.4, 6.6 | Open |
| G12 | In "Showing X of Y", is Y always the total in the system, even when a filter is active? | Decides the second number in every count check | 4.2, 5.6, 6.7, 7.1 – 7.3 | Open |
| G13 | What does an unauthorized user see: hidden nav item, 403 page, or redirect? What does the API return? | 1.3 and 1.4 list two outcomes each | 1.3, 1.4 | Open |
| G14 | How does "immediately" work for a new issuer (refetch, websocket, cache invalidation)? | 9.1 can't define "without refresh" | 9.1, 9.2 | Open |
| G15 | Do any roles besides L&D and Super Admin (for example PMT, HR, managers) have access? | Per `CLAUDE.md`, PMT access stays unconfirmed until the AC says so | 1.1 – 1.4 | Open |
| G16 | On session expiry, is the user shown an error or sent to the login page? | 8.5 lists two outcomes | 8.5 | Open |
| G17 | Are issuers with zero certifications listed in Filter by Issuer? | 4.3 depends on such an issuer being selectable | 4.3, 6.1 | Open |
| G18 | What does the Tags cell show for a certification with no tags (empty or dash)? | 8.2 lists two outcomes | 8.2 | Open |
| G19 | What does the page show when loading the certifications fails (server error, network drop)? | No test case covers it, and showing the "no certifications" empty state would mislead the user | — (no test case yet) | Open |
| G20 | Is a holder's expiry date stored for each holder, or calculated from the date they got the certification plus its Validity? (VGU-13151 sets Validity per certification in months, which suggests it's calculated, but doesn't say so.) | Decides whether the expiry-boundary test data can be set directly | 2.4, 9.6, 9.7 | Open — schema hint: `VGU-13148-certifications-db-schema.md` §2.5 (`expiry_date` is a column per holder) |
| G21 | Can a certification with **zero tags** exist? VGU-13151 makes Tag(s) required in Add New Certification, so only Phase I data migrated by VGU-13135, or a direct database change, could produce one | If it can't exist, 8.2 tests a state users can never reach and should be removed | 8.2 | Open — schema hint: VGU-13148 SQ2 (at least one tag isn't a DB rule) |
| G22 | The certifications API returns 40 per page (`page`, `size`), but the AC doesn't mention pagination. With more than 40 certifications, does the page load the rest (infinite scroll, "load more", page controls), or show only the first 40? Is there a maximum page size? | Certifications beyond the 40th could silently disappear from the page and from "Showing X of Y" | 5.6, 7.1 – 7.3 | Open |
| G23 | Certifications have an `isActive` flag that no AC mentions. Are inactive certifications listed on this page, counted, searchable, and selectable in Add New Certification? | Decides whether an inactive certification should appear at all, and in which counts | 2.4, 5.1 – 5.3, 7.1 | Open — schema hint: `VGU-13148-certifications-db-schema.md` §2.2 (`is_active`, default 1) |
| G24 | Holders have a status history (IN_PROCESS, FAILED, COMPLETED). Does *Holders* count every linked user, or only COMPLETED ones? Do IN_PROCESS / FAILED holders count toward Expiring Soon / Overdue? | Decides every count on the page; not mentioned in any AC | 2.4, 9.5 – 9.7 | Open — schema hint: `VGU-13148-certifications-db-schema.md` §2.6 (status IN_PROCESS / FAILED / COMPLETED) |

---

**Total Scenarios:** 44  
**Figma Reference:** https://www.figma.com/design/Nc2WUa5TEnffuWub1RQRrN/LF-Vyaguta-App---HRIS--v1.3-?node-id=4903-51733
