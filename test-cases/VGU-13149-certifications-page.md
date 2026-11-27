# VGU-13149 — Certifications Page Test Scenarios

**Ticket:** VGU-13149  
**Summary:** As an L&D user, I want to view, search, and filter all certifications on the Certifications page so that I can track company-wide credential metrics.  
**Status:** TO DO | **Priority:** Medium | **Assignee:** Anish Shrestha

---

## 1. Role-Based Access Control

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 1.1 | L&D user can access Certifications page | Log in as L&D user → Navigate to Learning & Development → Certifications | Page loads successfully |
| 1.2 | Super Admin can access Certifications page | Log in as Super Admin → Navigate to L&D → Certifications | Page loads successfully |
| 1.3 | Non-authorized role cannot access page | Log in as a regular employee/manager → Attempt to navigate to L&D → Certifications | Page is not accessible; either hidden from nav or shows 403/unauthorized |
| 1.4 | Direct URL access by unauthorized user | Log in as unauthorized role → Paste the Certifications page URL directly | Redirected or shown an unauthorized error |

---

## 2. Table Display & UI

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 2.1 | All required columns are visible | Load Certifications page as L&D user | Columns present: Certificate, Tags, Validity, Holders, Expiring Soon, Overdue |
| 2.2 | Tags with overflow show +N badge | Load a certification with more tags than fit inline | Visible tags shown; remaining count shown as +N badge |
| 2.3 | Tags within limit show no overflow badge | Load a certification with few tags | All tags shown inline, no +N badge |
| 2.4 | Holders, Expiring Soon, Overdue show correct counts | Verify counts against backend data | Counts match the actual number of users in each status |

---

## 3. Loading State

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 3.1 | Skeleton shown during initial data fetch | Load the page on a slow/throttled network | Loading skeleton displayed in place of table rows until data loads |
| 3.2 | Skeleton shown when search/filter triggers re-fetch | Apply a search term or filter | Skeleton or inline loader shown while results are fetching |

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
| 6.4 | Multi-select issuers | Select two or more issuers | Table shows certifications from any of the selected issuers (OR logic) |
| 6.5 | Deselecting all issuers clears filter | Select issuer(s) → Deselect all | Full unfiltered list is restored |
| 6.6 | Issuer filter combined with search | Select an issuer and type a search term | Only records matching both conditions shown |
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
| 8.1 | Very long certificate name | View a certification with a very long name | Name truncates or wraps without breaking layout |
| 8.2 | Certification with no tags | View a certification with zero tags | Tags column shows empty or a dash; no +N badge |
| 8.3 | Certification with no validity period | View a certification with no validity set | Validity column shows "—" or appropriate empty indicator |
| 8.4 | Search with special characters | Type %, ', `<script>` in search | Input sanitized; no crash, XSS, or error |
| 8.5 | Session expiry on the page | Leave the page open until session expires → Interact | Appropriate session error or redirect to login |

---

## 9. Integration / Dependency Tests

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 9.1 | New issuer (created via VGU-13152) appears in Filter by Issuer dropdown immediately | Create a new issuer → Return to Certifications page → Open Filter by Issuer | Newly created issuer is present without page refresh |
| 9.2 | New issuer appears in Add New Certification modal issuer selector | Create a new issuer → Open Add New Certification modal | New issuer is listed in the issuer dropdown inside the modal |
| 9.3 | User linked to certification via DB → certification appears on user's profile | Link a user to a certification via database/admin → Navigate to that user's profile page | The certification is visible under the user's profile certifications section |
| 9.4 | User unlinked from certification → removed from user's profile | Remove user–certification link via DB/admin → Check user's profile | Certification no longer appears on the user's profile |
| 9.5 | Multiple users linked to same certification → all reflected in Holders count | Link 3 users to a certification → Check Holders count on Certifications page | Holders count shows 3 |
| 9.6 | Expiring certification linked to user → reflected in Expiring Soon count | Link a user to a certification expiring within the threshold window → Check page | Expiring Soon count increments correctly |
| 9.7 | Overdue certification linked to user → reflected in Overdue count | Link a user to an expired certification → Check page | Overdue count increments correctly |

---

**Total Scenarios:** 44  
**Figma Reference:** https://www.figma.com/design/Nc2WUa5TEnffuWub1RQRrN/LF-Vyaguta-App---HRIS--v1.3-?node-id=4903-51733
