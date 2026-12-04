# VGU-13152 — Add New Issuer Test Scenarios

**Ticket:** VGU-13152  
**Summary:** As an L&D user, I want to add a new certification issuer with a logo so that certifications can be grouped under verified providers.  
**Status:** TO DO | **Priority:** Medium | **Assignee:** Developer (name removed)

---

## 1. Modal Access & UI

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 1.1 | Add New Issuer button is visible to L&D user | Log in as L&D → Navigate to L&D → Certifications | Add New Issuer button is visible on the page |
| 1.2 | Add New Issuer button is visible to Super Admin | Log in as Super Admin → Navigate to Certifications | Button is visible |
| 1.3 | Button is not visible to unauthorized role | Log in as a non-L&D/non-Admin user | Button is not present |
| 1.4 | Clicking button opens modal | Click Add New Issuer | Modal opens matching approved Figma design |
| 1.5 | Modal contains correct fields | Open modal | Contains Issuer Name (required) field and Image upload area |
| 1.6 | Modal can be closed/dismissed | Open modal → Click cancel / close (X) | Modal closes; no issuer is created |

---

## 2. Issuer Name Validation

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 2.1 | Submit with empty issuer name | Open modal → Leave name blank → Submit | Validation error shown: issuer name is required |
| 2.2 | Submit with whitespace-only name | Enter "   " as issuer name → Submit | Treated as empty; validation error shown |
| 2.3 | Submit with duplicate issuer name | Enter a name that already exists → Submit | Validation error shown indicating duplicate issuer |
| 2.4 | Duplicate name check is case-insensitive | Enter existing name in different case (e.g. "AWS" vs "aws") → Submit | Either a duplicate error is shown, or a second issuer is created, depending on the answer to G2 (blocked by G2) |
| 2.5 | Valid unique issuer name accepted | Enter a new unique name → Submit | No validation error; issuer created |
| 2.6 | Issuer name with special characters | Enter "AWS & Co." or similar → Submit | Accepted and stored correctly |
| 2.7 | Very long issuer name | Enter a name exceeding max character limit → Submit | Appropriate error or input is capped at the limit (blocked by G1) |

---

## 3. Image Upload — Valid Cases

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 3.1 | Upload valid PNG via click | Click upload area → Select a PNG ≤ 2 MB | File accepted; preview shown |
| 3.2 | Upload valid JPG via click | Click upload area → Select a JPG ≤ 2 MB | File accepted; preview shown |
| 3.3 | Upload valid PNG via drag-and-drop | Drag a PNG ≤ 2 MB onto upload area | File accepted; preview shown |
| 3.4 | Upload valid JPG via drag-and-drop | Drag a JPG ≤ 2 MB onto upload area | File accepted; preview shown |
| 3.5 | Image is optional — submit without image | Enter valid name → Leave image blank → Submit | Issuer created successfully without a logo |
| 3.6 | Replace uploaded image before submit | Upload an image → Upload a different image | Second image replaces the first |

---

## 4. Image Upload — Invalid Cases

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 4.1 | Upload file exceeding 2 MB | Select or drag an image > 2 MB | Validation error: file size exceeds limit |
| 4.2 | Upload unsupported format (PDF) | Select a .pdf file | Validation error: only PNG or JPG allowed |
| 4.3 | Upload unsupported format (GIF) | Select a .gif file | Validation error: unsupported format |
| 4.4 | Upload unsupported format (SVG) | Select an .svg file | Validation error: unsupported format |
| 4.5 | Upload file with wrong extension but valid MIME type | Rename a JPG to .txt → Upload | Handled gracefully based on MIME type check |

---

## 5. Successful Creation & Downstream Effects

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 5.1 | Issuer appears in Filter by Issuer dropdown immediately | Create a new issuer → Open Filter by Issuer dropdown | Newly created issuer is present without page refresh |
| 5.2 | Issuer appears in Add New Certification modal immediately | Create a new issuer → Open Add New Certification modal | New issuer is listed in the issuer selector |
| 5.3 | Modal closes after successful creation | Submit valid issuer details | Modal closes and success feedback shown (toast/notification) |
| 5.4 | Issuer with logo displays logo correctly | Create issuer with an image → Find it in the dropdown | Logo renders correctly next to the issuer name |

---

## 6. Edge Cases

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 6.1 | Submit button disabled while request is in-flight | Click Submit on a valid form | Button disabled/shows loading state until response returns |
| 6.2 | Network error during submission | Trigger a network failure → Submit | Error message shown; modal stays open with form data intact |
| 6.3 | Drag non-image file onto upload area | Drag a .zip or .docx onto upload area | Validation error; file rejected |
| 6.4 | Drag multiple files at once | Drag two images simultaneously onto upload area | Only one file accepted or appropriate error shown |
| 6.5 | XSS in issuer name | Enter `<script>alert(1)</script>` as issuer name | Input sanitized; no script execution |
| 6.6 | Session expiry during modal interaction | Fill modal → Let session expire → Submit | Appropriate session error shown; form data preserved if possible |

---

## 7. Integration / Dependency Tests

| ID  | Scenario | Steps | Expected Result |
|-----|----------|-------|-----------------|
| 7.1 | New issuer appears in Filter by Issuer dropdown on Certifications page immediately | Create issuer → Go to Certifications page → Open Filter by Issuer | New issuer present without page refresh |
| 7.2 | New issuer appears in Add New Certification modal issuer selector immediately | Create issuer → Open Add New Certification modal | New issuer listed in issuer dropdown inside the modal |
| 7.3 | Issuer with logo — logo renders correctly in Filter by Issuer dropdown | Create issuer with PNG logo → Open Filter by Issuer | Logo displayed next to issuer name in dropdown |
| 7.4 | Issuer without logo — placeholder shown consistently in all locations | Create issuer without image → Check Filter by Issuer and Add New Certification modal | Consistent placeholder/blank shown in both locations |
| 7.5 | User linked to certification under this issuer → appears on user's profile | Create issuer → Create certification under issuer → Link user to certification via DB → Check user profile | Certification (with correct issuer) visible on user's profile |

---

## 8. Open Questions / Gaps

The AC is silent on these points. A test case marked "blocked by Gn" can't be passed or failed until Gn is answered. Post the open gaps on the Jira ticket for the product owner or developers.

| ID | Question | Why it matters | Affected test cases | Status |
|----|----------|----------------|---------------------|--------|
| G1 | What are the min and max lengths of Issuer Name? At max+1, does the input stop accepting characters or show an error? | No boundary can be tested without the limit | 2.7 | Open — schema hint: VGU-13148 SC3 (column is varchar(255): an upper bound, not the rule) |
| G2 | Is the duplicate check case-insensitive (`AWS` vs `aws`)? | Decides whether 2.4 expects an error or a new issuer | 2.3, 2.4 | Open — schema hint: VGU-13148 SC1 (UNIQUE key ignores case) |
| G3 | Is the name trimmed before saving and before the duplicate check? Does trimming also remove non-breaking spaces, tabs and line feeds? | Decides whether `"AWS "` is a duplicate and whether invisible characters count as empty | 2.2, 2.3, 2.5 | Open — schema hint: VGU-13148 SC1 (UNIQUE key ignores trailing spaces) |
| G4 | Which characters are allowed in Issuer Name (Unicode, emoji, HTML characters)? Are disallowed characters rejected or escaped? | "Accepted and stored correctly" in 2.6 has no defined character set | 2.6, 6.5 | Open — schema hint: VGU-13148 SC2 (emoji can't be stored) |
| G5 | What is the exact text of each message: required, duplicate, size, format, network, session, success toast? | Expected results can only say "an error is shown" | 2.1, 2.3, 4.1 – 4.4, 5.3, 6.2, 6.6 | Open |
| G6 | When does validation run: on blur, on change, or on submit? Is it also enforced server-side? | Decides when the error appears and whether an API call is sent | 2.1, 2.2, 2.7, 4.1 – 4.4 | Open |
| G7 | What shows for an issuer with no logo (placeholder image, initials, blank)? | 7.4 needs a defined fallback to compare against | 3.5, 7.4 | Open |
| G8 | How does "immediately available" work (optimistic update, refetch, websocket)? Must other open tabs or users see the new issuer without a refresh? | 5.1, 5.2, 7.1, 7.2 can't define "immediately" | 5.1, 5.2, 7.1, 7.2 | Open |
| G9 | Is issuer-name uniqueness enforced at the database level, so two simultaneous requests can't both succeed? | Concurrent duplicates bypass a UI-only check | 2.3 | Open — schema hint: VGU-13148 SC1 (`name` has a UNIQUE key) |
| G10 | What is the create-issuer API endpoint and response contract (status codes, error body)? | API-level negative and permission tests need it | 1.3, 2.1 | Open |
| G11 | Do any roles besides L&D and Super Admin (for example PMT or HR) have access? | Per `CLAUDE.md`, PMT access stays unconfirmed until the AC says so | 1.1 – 1.3 | Open |
| G12 | After a session expires mid-form, should the name and logo be restored once the user signs in again? (6.6 says "if possible".) | "If possible" can't be passed or failed | 6.6 | Open |

---

**Total Scenarios:** 38  
**Figma Reference:** https://www.figma.com/design/Nc2WUa5TEnffuWub1RQRrN/LF-Vyaguta-App---HRIS--v1.3-?node-id=4903-51733
