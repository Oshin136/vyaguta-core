# VGU-13152 — Add New Issuer: Test Data Matrix

**Ticket:** VGU-13152 — As an L&D user, I want to add a new certification issuer with a logo so that certifications can be grouped under verified providers.
**Source of rules:** `test-cases/VGU-13152-add-new-issuer.md` (AC-derived scenarios) + `CLAUDE.md` role definitions.
**Traceability:** The **TC Ref** column links each row to scenario IDs in `VGU-13152-add-new-issuer.md`. `—` = a matrix-only row with no matching test case.
**Open questions:** Requirement gaps (G1 – G12) live in the test-case file, §8. This file adds only data-level questions (D1 – D5). Both are listed with their working assumptions in §C.

---

## Input fields / parameters

| # | Field | Type | Rules from AC | Not in AC (see §C) |
|---|-------|------|---------------|--------------------|
| F1 | **Role** (who submits) | Session / token | L&D and Super Admin can add issuers. Employee cannot. | Status codes for no token, expired session and wrong role (G10); other roles (G11) |
| F2 | **Issuer Name** | Text, required | Required. Must be unique (no duplicate issuer). | Min/max length (G1); case-sensitivity of duplicates (G2); trimming and invisible whitespace (G3); allowed characters (G4) |
| F3 | **Logo File** | Image upload, optional | Optional. **PNG or JPG only.** | `.jpeg` and upper-case extensions (D1); content vs extension check (D3); 0-byte, corrupt and multiple files (D4); dimensions (D5) |
| F4 | **File Size** | Bytes | **≤ 2 MB** | Whether 2 MB means 2,097,152 or 2,000,000 bytes (D2). TD-44 shows which one the app uses |
| F5 | **Upload Method** | Click / Drag-and-drop | Both click-to-browse and drag-and-drop are supported | Multiple-file drop behaviour (D4) |

### Partitions and boundaries per field

| Field | Valid partitions | Invalid partitions | Boundary values (min-1 / min / min+1 / max-1 / max / max+1) |
|-------|------------------|--------------------|--------------------------------------------------------------|
| Issuer Name | Plain ASCII; ASCII with special chars (`& . ( ) # ' -`) | Empty; whitespace-only (space, non-breaking space, tab/line feed); null (API); duplicate (exact); over max length | 0 (`""`) / 1 (`Q`) / 2 (`QA`) / 99 / 100 / 101 chars |
| Issuer Name: undefined partitions | Mixed case of an existing name; leading/trailing spaces; Unicode/emoji | — | — |
| Logo File | None; PNG (`image/png`); JPG (`image/jpeg`) | GIF; PDF; SVG; disguised file (wrong content behind a `.png` name); corrupt image (TBD) | — |
| File Size | 1 B – 2,097,152 B | > 2,097,152 B | 0 B (TBD) / — / — / 2,097,151 B / 2,097,152 B / 2,097,153 B; plus 2,000,001 B to identify the MB definition |
| Upload Method | Click; Drag-and-drop | Multiple files in one drop (TBD) | — |
| Role | L&D; Super Admin | Employee (UI); Employee (API); Unauthenticated (API); Expired session | — |

### Notation

| Token | Meaning |
|-------|---------|
| `A{n}` | The letter `A` repeated *n* times (for example, `A{100}` is exactly 100 characters). In Playwright: `'A'.repeat(n)` |
| `␣` | One ordinary space (U+0020), shown as `␣` so it's visible. Type a real space |
| `{NBSP}` | Non-breaking space, U+00A0 |
| `{TAB}` / `{LF}` | Tab (U+0009) / line feed (U+000A) |
| `<EMPTY>` | An empty string `""` that is sent or typed on purpose |
| `<NULL>` | JSON `null`, sent directly to the API. Not the text "null" |
| `<NONE>` | No logo file is attached |
| `<N/A>` | The column does not apply to this row |
| `<NO TOKEN>` | Request sent with no auth token |

Expand the tokens to real values before typing or sending the data.

### Preconditions

Everything below must exist before the rows that use it are run. This section says **what** is needed. How to create it (seeding method, padding files to exact sizes, test-account setup) is environment setup and isn't covered here.

| ID | Item | Type | Specification | Used by |
|----|------|------|---------------|---------|
| P1 | `Test Issuer Existing` | Seed record | An issuer with exactly this name exists. Every other row uses a unique name, so rows don't interfere with each other | TD-18 – TD-20 |
| P2 | One user per role | Environment | Active users with the L&D, Super Admin and Employee roles | All rows |
| P3 | `test-logo-NN.png` / `test-logo-NN.jpg` | Fixture | Valid PNG or JPG at the byte size given in the row (NN = the row number) | TD-01, 02, 04, 05, 07, 10, 15, 16, 18, 22, 29, 34, 36, 39, 40 |
| P4 | `size-2097151.png`, `size-2097152.png`, `size-2097153.png` | Fixture | Valid PNGs of exactly 2,097,151 / 2,097,152 / 2,097,153 bytes. All PNG, so a format difference can't affect the size result | TD-12 – TD-14 |
| P5 | `size-2000001.png` | Fixture | Valid PNG of exactly 2,000,001 bytes | TD-44 |
| P6 | `test-logo.gif`, `test-logo.pdf` | Fixture | Real GIF and PDF files, 300,000 bytes | TD-23, TD-24 |
| P7 | `test-logo.jpeg` | Fixture | Valid JPG content with a `.jpeg` extension | TD-25 |
| P8 | `TEST-LOGO.PNG`, `TEST-LOGO.JPG` | Fixture | Valid images with upper-case extensions, 102,400 bytes | TD-41, TD-42 |
| P9 | `test-logo-fake.png` | Fixture | Plain-text content `This is not an image.` saved with a `.png` extension (real MIME type `text/plain`) | TD-26 |
| P10 | `test-logo-xss.svg` | Fixture | `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>` | TD-32 |
| P11 | `empty-logo.png` | Fixture | 0-byte file | TD-27 |
| P12 | `corrupt-logo.png` | Fixture | First 1,024 bytes of a valid PNG (valid header, truncated image data) | TD-43 |
| P13 | `test-logo-a.png`, `test-logo-b.jpg` | Fixture | Valid images, 102,400 bytes each | TD-28 |

---

## A. Test Data Matrix

| TD-ID | TC Ref | Scenario | Category | Role | Issuer Name | Logo File | File Size (bytes) | Upload Method | Expected Result | Expected Message / Status Code | Priority | Technique |
|-------|--------|----------|----------|------|-------------|-----------|-------------------|---------------|-----------------|-------------------------------|----------|-----------|
| TD-01 | 2.5, 2.6, 3.1, 5.3 | Valid: L&D, PNG via click, special-char name | Positive | L&D | `Test & Co. (Cert) #1` | test-logo-01.png | 512000 | Click | Issuer created. Modal closes. Name stored and shown exactly as `Test & Co. (Cert) #1` (not `&amp;`). Logo renders in Filter by Issuer. | 201 Created; success toast (text TBD – clarify) | High | Pairwise |
| TD-02 | 2.6, 3.4 | Valid: L&D, JPG via drag-and-drop, special-char name | Positive | L&D | `Test Issuer O'Brien-Beta` | test-logo-02.jpg | 1048576 | Drag-and-drop | Issuer created with the JPG logo. Apostrophe and hyphen stored unchanged. | 201 Created | High | Pairwise |
| TD-03 | 3.5, 7.4 | Valid: L&D, no logo, plain name | Positive | L&D | `Test Issuer Gamma` | `<NONE>` | `<N/A>` | `<N/A>` | Issuer created without a logo. Filter by Issuer and Add New Certification both show the same fallback (fallback design TBD – clarify). | 201 Created | High | Pairwise |
| TD-04 | 1.2, 3.3 | Valid: Super Admin, PNG via drag-and-drop, plain name | Positive | Super Admin | `Test Issuer Delta` | test-logo-04.png | 1048576 | Drag-and-drop | Issuer created with PNG logo. | 201 Created | High | Pairwise |
| TD-05 | 1.2, 3.2 | Valid: Super Admin, JPG via click, plain name | Positive | Super Admin | `Test Issuer Epsilon` | test-logo-05.jpg | 204800 | Click | Issuer created with JPG logo. | 201 Created | Medium | Pairwise |
| TD-06 | 1.2, 2.6, 3.5 | Valid: Super Admin, no logo, special-char name | Positive | Super Admin | `Test Issuer #6 (Zeta) & Partners` | `<NONE>` | `<N/A>` | `<N/A>` | Issuer created without logo. Name stored unchanged. | 201 Created | Medium | Pairwise |
| TD-07 | 2.5, 2.7 | Name length = min (1 char) | Boundary | L&D | `Q` | test-logo-07.png | 102400 | Click | Issuer created. | 201 Created | Medium | BVA |
| TD-08 | 2.5, 2.7 | Name length = min+1 (2 chars) | Boundary | L&D | `QA` | `<NONE>` | `<N/A>` | `<N/A>` | Issuer created. | 201 Created | Low | BVA |
| TD-09 | 2.7 | Name length = max-1 (99 chars) | Boundary | L&D | `A{99}` | `<NONE>` | `<N/A>` | `<N/A>` | Issuer created. All 99 chars stored. No truncation in the dropdowns, or truncation with full name on hover (TBD – clarify). | 201 Created | Medium | BVA |
| TD-10 | 1.2, 2.7 | Name length = max (100 chars) | Boundary | Super Admin | `A{100}` | test-logo-10.jpg | 102400 | Click | Issuer created. Exactly 100 chars stored. | 201 Created | High | BVA |
| TD-11 | 2.7 | Name length = max+1 (101 chars) | Boundary | L&D | `A{101}` | `<NONE>` | `<N/A>` | `<N/A>` | No issuer created. UI behaviour TBD – clarify: either the input stops at 100 chars or an error is shown. Sending 101 chars directly to the API must be rejected. | UI msg TBD – clarify; API 400 | High | BVA |
| TD-12 | 3.1, 4.1 | File size = max-1 (2,097,151 B) | Boundary | L&D | `Test Issuer Size Below` | size-2097151.png | 2097151 | Click | File accepted, preview shown, issuer created. | 201 Created | Medium | BVA |
| TD-13 | 3.3, 4.1 | File size = max (exactly 2 MiB) | Boundary | L&D | `Test Issuer Size Exact` | size-2097152.png | 2097152 | Drag-and-drop | File accepted, issuer created. | 201 Created | High | BVA |
| TD-14 | 4.1 | File size = max+1 (2,097,153 B) | Boundary | L&D | `Test Issuer Size Over` | size-2097153.png | 2097153 | Click | File rejected when selected. Submit blocked. Name stays filled in. No issuer created. | Size error (text TBD – clarify); API 413 or 400 | High | BVA |
| TD-15 | 2.1 | Empty name (min-1 length) | Negative | L&D | `<EMPTY>` | test-logo-15.png | 102400 | Click | Required-field error. No API call sent. Modal stays open with logo still attached. | Required msg (text TBD – clarify); 400 if sent | High | EP |
| TD-16 | 2.2 | Whitespace-only name (3 spaces) | Negative | L&D | `"␣␣␣"` | test-logo-16.png | 102400 | Click | Treated as empty: required-field error. No issuer created. | Required msg (TBD – clarify); API 400 | High | EP |
| TD-17 | 2.1 | Null name (JSON null) sent directly to API | Negative | L&D | `<NULL>` | `<NONE>` | `<N/A>` | API | Rejected. No issuer created. No 500 error. | 400 Bad Request | Medium | EP |
| TD-18 | 2.3 | Duplicate name, exact match | Negative | L&D | `Test Issuer Existing` | test-logo-18.png | 102400 | Click | Duplicate error. No second record. Modal stays open with data kept. | Duplicate msg (text TBD – clarify); 409 Conflict | High | Rule |
| TD-19 | 2.4 | Duplicate name, different case | Negative | L&D | `TEST ISSUER EXISTING` | `<NONE>` | `<N/A>` | `<N/A>` | TBD – clarify (AC does not define case-sensitivity) | TBD – clarify | High | Rule |
| TD-20 | 2.3 | Duplicate name + trailing space | Edge | L&D | `"Test Issuer Existing␣"` | `<NONE>` | `<N/A>` | `<N/A>` | TBD – clarify (depends on whether input is trimmed before the duplicate check) | TBD – clarify | Medium | Rule |
| TD-21 | 2.5 | Leading/trailing spaces on a new name | Edge | Super Admin | `"␣␣Test Issuer Trim␣␣"` | `<NONE>` | `<N/A>` | `<N/A>` | TBD – clarify whether stored as `Test Issuer Trim` (trimmed) or as typed | TBD – clarify | Medium | EP |
| TD-22 | 2.6 | Unicode + emoji name | Edge | L&D | `Tëst Issuer 認証 🎓` | test-logo-22.png | 102400 | Drag-and-drop | TBD – clarify (allowed character set not in AC). If accepted, renders byte-identical in modal, toast, Filter by Issuer and Add New Certification. | TBD – clarify | Medium | EP |
| TD-23 | 4.3 | Unsupported image format (GIF) | Negative | L&D | `Test Issuer Gif` | test-logo.gif | 300000 | Click | File rejected. Only PNG/JPG allowed. No issuer created with this file. | Format msg (TBD – clarify); API 415 or 400 | High | EP |
| TD-24 | 4.2, 6.3 | Non-image format (PDF) | Negative | Super Admin | `Test Issuer Pdf` | test-logo.pdf | 300000 | Drag-and-drop | File rejected on drop. Name stays filled in. | Format msg (TBD – clarify); API 415 or 400 | Medium | EP |
| TD-25 | 3.2 | `.jpeg` extension (JPG content) | Edge | L&D | `Test Issuer Jpeg Ext` | test-logo.jpeg | 300000 | Click | TBD – clarify (AC says "JPG"; `.jpeg` is the same format) | TBD – clarify | Medium | EP |
| TD-26 | 4.5 | MIME bypass: plain-text file renamed to `.png` | Security | L&D | `Test Issuer Mime` | test-logo-fake.png | 2048 | Click | Rejected by a server-side content/MIME check, not only the extension. No file stored. | API 415 or 400; msg TBD – clarify | High | EP |
| TD-27 | — | 0-byte PNG (file size min-1) | Edge | L&D | `Test Issuer Zero Byte` | empty-logo.png | 0 | Click | TBD – clarify. Must not create an issuer with a broken image. | TBD – clarify | Low | BVA |
| TD-28 | 6.4 | Two files dropped at once | Edge | L&D | `Test Issuer Multi Drop` | test-logo-a.png + test-logo-b.jpg (102,400 B each) | 102400 | Drag-and-drop | TBD – clarify (reject both / accept first / error). Exactly 0 or 1 logo is attached, never 2. | TBD – clarify | Medium | Rule |
| TD-29 | 3.6 | Replace logo before submit | Edge | Super Admin | `Test Issuer Replace` | test-logo-01.png (512,000 B) → test-logo-02.jpg | 1048576 | Click → Drag-and-drop | Preview shows the JPG only. Saved issuer has the JPG logo. The PNG is not stored. File size column = the final (submitted) file. | 201 Created | Medium | Rule |
| TD-30 | 6.5 | XSS script in name | Security | L&D | `<script>alert('TD30')</script>` | `<NONE>` | `<N/A>` | `<N/A>` | No script runs in the modal, toast, Filter by Issuer or Add New Certification. Rejected vs stored as escaped literal text: TBD – clarify. | 201 (stored escaped) or 400 – TBD – clarify | High | EP |
| TD-31 | 2.6 | SQL injection in name | Security | Super Admin | `Test'); DROP TABLE issuers;--` | `<NONE>` | `<N/A>` | `<N/A>` | Stored as literal text (or rejected). The issuers table and existing issuers are unchanged. No 500 error. | 201 or 400 – TBD – clarify; never 500 | High | EP |
| TD-32 | 4.4 | SVG with embedded script | Security | L&D | `Test Issuer Svg` | test-logo-xss.svg | 1024 | Drag-and-drop | Rejected as unsupported format. No script runs, including in a preview. | Format msg (TBD – clarify); API 415 or 400 | High | EP |
| TD-33 | 1.3 | Employee cannot see Add New Issuer | Role | Employee | `<N/A>` | `<N/A>` | `<N/A>` | UI | Add New Issuer button is not shown on any page the Employee can reach. | `<N/A>` | High | Rule |
| TD-34 | 1.3 | Employee calls create-issuer API directly | Role | Employee | `Test Issuer Employee Bypass` | test-logo-34.png | 102400 | API | Request rejected. No issuer created. | 403 Forbidden | High | Rule |
| TD-35 | 1.3 | Unauthenticated call to create-issuer API | Role | `<NO TOKEN>` | `Test Issuer No Auth` | `<NONE>` | `<N/A>` | API | Request rejected. No issuer created. | 401 Unauthorized | High | Rule |
| TD-36 | 6.2 | Network failure on submit | Negative | L&D | `Test Issuer Offline` | test-logo-36.png | 512000 | Click | Error shown. Modal stays open. Name and logo preview kept. No issuer created. Resubmitting after reconnect creates exactly 1 issuer. | Network error msg (TBD – clarify) | High | Rule |
| TD-37 | 6.1 | Double-click Submit (in-flight lock) | Edge | L&D | `Test Issuer Double Click` | `<NONE>` | `<N/A>` | `<N/A>` | Submit is disabled from the first click until the response arrives. Exactly 1 issuer created. | 1 × 201 Created | High | Rule |
| TD-38 | 2.3 | Same new name submitted at the same time by 2 users | Edge | L&D + Super Admin | `Test Issuer Race` | `<NONE>` | `<N/A>` | `<N/A>` | Exactly 1 record in DB. One user gets success, the other gets the duplicate error. | 201 + 409 | Medium | Rule |
| TD-39 | 5.1, 5.2, 5.4, 7.1, 7.2, 7.3 | New issuer available downstream without refresh | Positive | L&D | `Test Issuer Downstream` | test-logo-39.png | 512000 | Click | Without a page reload, the new issuer and its logo are listed in (a) Filter by Issuer on the Certifications page and (b) the issuer selector in the Add New Certification modal. | 201 Created | High | Rule |
| TD-40 | 6.6 | Session expired before submit | Negative | L&D | `Test Issuer Session` | test-logo-40.png | 102400 | Click | Submit is rejected and the user sees a session-expired message or the login page. No issuer created. After signing in again, name and logo are still filled in (TBD – clarify: AC says "if possible"). | 401 Unauthorized; msg TBD – clarify | Medium | Rule |
| TD-41 | 3.1 | Upper-case extension `.PNG` | Edge | L&D | `Test Issuer Upper Png` | TEST-LOGO.PNG | 102400 | Click | TBD – clarify (D1). If accepted, behaves exactly like a lower-case `.png` upload. | TBD – clarify | Medium | EP |
| TD-42 | 3.4 | Upper-case extension `.JPG` | Edge | Super Admin | `Test Issuer Upper Jpg` | TEST-LOGO.JPG | 102400 | Drag-and-drop | TBD – clarify (D1). If accepted, behaves exactly like a lower-case `.jpg` upload. | TBD – clarify | Low | EP |
| TD-43 | — | Corrupt PNG (valid header, truncated data) | Edge | L&D | `Test Issuer Corrupt` | corrupt-logo.png | 1024 | Click | TBD – clarify (D4). Must not create an issuer that shows a broken-image icon in Filter by Issuer or Add New Certification. No 500 error. | TBD – clarify; never 500 | Medium | EP |
| TD-44 | 4.1 | File size = 2,000,001 B (decimal 2 MB + 1) | Boundary | L&D | `Test Issuer Size Decimal` | size-2000001.png | 2000001 | Click | Identifies the MB definition. Accepted → the app uses binary MB (2,097,152 B) and TD-12 – TD-14 stand. Rejected → the app uses decimal MB (2,000,000 B): re-base TD-12 – TD-14 to 1,999,999 / 2,000,000 / 2,000,001 B. | 201 Created (binary) or size error (decimal) | High | BVA |
| TD-45 | 2.2 | Non-breaking-space-only name | Negative | L&D | `{NBSP}{NBSP}{NBSP}` | `<NONE>` | `<N/A>` | `<N/A>` | Treated as empty: required-field error. No issuer created. An issuer whose name looks blank is a bug. | Required msg (TBD – clarify); API 400 | High | EP |
| TD-46 | 2.2 | Tab + line-feed-only name (pasted) | Negative | L&D | `{TAB}{LF}` | `<NONE>` | `<N/A>` | `<N/A>` | Treated as empty: required-field error. No issuer created. | Required msg (TBD – clarify); API 400 | Medium | EP |

---

## B. Coverage Summary

### Rows per category

| Category | Rows | TD-IDs |
|----------|------|--------|
| Positive | 7 | TD-01 – TD-06, TD-39 |
| Boundary | 9 | TD-07 – TD-14, TD-44 |
| Negative | 11 | TD-15 – TD-19, TD-23, TD-24, TD-36, TD-40, TD-45, TD-46 |
| Edge | 12 | TD-20 – TD-22, TD-25, TD-27 – TD-29, TD-37, TD-38, TD-41 – TD-43 |
| Security | 4 | TD-26, TD-30 – TD-32 |
| Role | 3 | TD-33 – TD-35 |
| **Total** | **46** | |

**By technique:** Pairwise 6 · BVA 10 · EP 17 · Rule 13
**By priority:** High 25 · Medium 18 · Low 3
**Rows whose expected result is fully "TBD – clarify":** 10 (TD-19, 20, 21, 22, 25, 27, 28, 41, 42, 43). Rows TD-11, TD-30, TD-31 and TD-40 are partly TBD.

### Pairwise proof (valid combinations, TD-01 – TD-06)

Factors: Role {L&D, Super Admin} × Logo {PNG, JPG, None} × Upload Method {Click, Drag} × Name class {Plain, Special-char}. Upload Method does not apply when Logo = None. The 6 rows cover every pair of values from any two factors:

| Pair | Covered by |
|------|-----------|
| Role × Logo (6 pairs) | 01 L&D-PNG · 02 L&D-JPG · 03 L&D-None · 04 SA-PNG · 05 SA-JPG · 06 SA-None |
| Role × Method (4) | 01 L&D-Click · 02 L&D-Drag · 04 SA-Drag · 05 SA-Click |
| Role × Name (4) | 01 L&D-Special · 03 L&D-Plain · 04 SA-Plain · 06 SA-Special |
| Logo × Method (4) | 01 PNG-Click · 04 PNG-Drag · 05 JPG-Click · 02 JPG-Drag |
| Logo × Name (6) | 01 PNG-Special · 04 PNG-Plain · 02 JPG-Special · 05 JPG-Plain · 03 None-Plain · 06 None-Special |
| Method × Name (4) | 01 Click-Special · 05 Click-Plain · 02 Drag-Special · 04 Drag-Plain |

An exhaustive set would need 2 × (2×2 + 1) × 2 = **20** rows. Pairwise covers every pair in **6**.

### Test-case traceability

Every scenario in `VGU-13152-add-new-issuer.md` that takes input data has at least one row. Scenarios with no data dimension (1.4 modal opens, 1.5 fields present, 1.6 cancel, 7.5 profile link via DB) are tested from the test-case file directly.

| Test case | Rows |
|-----------|------|
| 1.2 Super Admin access | TD-04, 05, 06, 10 |
| 1.3 Unauthorized role | TD-33, 34, 35 |
| 2.1 Empty name | TD-15, 17 |
| 2.2 Whitespace-only | TD-16, 45, 46 |
| 2.3 Duplicate | TD-18, 20, 38 |
| 2.4 Case-insensitive duplicate | TD-19 |
| 2.5 Valid unique name | TD-01, 07, 08, 21 |
| 2.6 Special characters | TD-01, 02, 06, 22, 31 |
| 2.7 Long name | TD-07 – TD-11 |
| 3.1 – 3.4 Valid PNG/JPG, click/drag | TD-01, 02, 04, 05, 12, 13, 25, 41, 42 |
| 3.5 No image | TD-03, 06 |
| 3.6 Replace image | TD-29 |
| 4.1 Over 2 MB | TD-12, 13, 14, 44 |
| 4.2 PDF | TD-24 |
| 4.3 GIF | TD-23 |
| 4.4 SVG | TD-32 |
| 4.5 Wrong extension / MIME | TD-26 |
| 5.1 – 5.4, 7.1 – 7.4 Downstream | TD-03, 39 |
| 5.3 Modal closes | TD-01 |
| 6.1 In-flight lock | TD-37 |
| 6.2 Network error | TD-36 |
| 6.3 Non-image drag | TD-24 |
| 6.4 Multiple files | TD-28 |
| 6.5 XSS | TD-30 |
| 6.6 Session expiry | TD-40 |
| — (matrix-only) | TD-27, 43 |

### Fields and partitions covered

| Field | Partition / value | Rows |
|-------|-------------------|------|
| Role | L&D ✔ · Super Admin ✔ · Employee UI ✔ · Employee API ✔ · No token ✔ · Expired session ✔ · Two users at once ✔ | 01–06, 33, 34, 35, 40, 38 |
| Issuer Name: length | 0 ✔ · 1 ✔ · 2 ✔ · 99 ✔ · 100 ✔ · 101 ✔ | 15, 07, 08, 09, 10, 11 |
| Issuer Name: content | Plain ✔ · Special chars ✔ · Whitespace-only: space ✔ / non-breaking space ✔ / tab + line feed ✔ · null ✔ · Leading/trailing spaces ✔ · Unicode/emoji ✔ · Script injection ✔ · SQL injection ✔ | 03, 01, 16, 45, 46, 17, 21, 22, 30, 31 |
| Issuer Name: uniqueness | Exact duplicate ✔ · Case-variant duplicate ✔ · Duplicate + trailing space ✔ · Concurrent duplicate ✔ | 18, 19, 20, 38 |
| Logo File: format | None ✔ · PNG ✔ · JPG ✔ · `.jpeg` ✔ · Upper-case `.PNG` / `.JPG` ✔ · GIF ✔ · PDF ✔ · SVG + script ✔ · Disguised MIME ✔ · Corrupt ✔ | 03, 01, 02, 25, 41, 42, 23, 24, 32, 26, 43 |
| File Size | 0 B ✔ · 2,000,001 ✔ · 2,097,151 ✔ · 2,097,152 ✔ · 2,097,153 ✔ | 27, 44, 12, 13, 14 |
| Upload Method | Click ✔ · Drag-and-drop ✔ · Multi-file drop ✔ · Replace before submit ✔ | 01, 02, 28, 29 |
| Cross-field / system rules | Invalid file keeps valid name (14, 24) · Empty name keeps attached logo (15) · In-flight lock (37) · Network failure keeps form data (36) · Expired session keeps form data (40) · Shows up downstream without a refresh (39) · Same no-logo fallback in both places (03) | — |

**Not applicable:** dates (leap-year, month-end, past/today/future) and numeric negatives/zero/decimals. VGU-13152 has no date or numeric input fields. The only numeric value is file size, which is covered above.

**Out of scope for this ticket:** Employee access to the Certifications page by direct URL (`CLAUDE.md` rule 1). This feature is a modal on that page, not a page of its own, so the direct-URL test belongs to VGU-13149 (test case 1.4 there). This ticket covers the API bypass instead (TD-34).

**Super Admin access:** Rows TD-04 – TD-06 and TD-10 treat Super Admin like L&D. That isn't an assumption: `CLAUDE.md` defines Super Admin as having full access.

---

## C. Open Questions

One list per ticket. **G** = a requirement gap, defined in the test-case file (`VGU-13152-add-new-issuer.md`, §8). **D** = a data-level question that only came up while choosing exact values, so it lives here.

Rows blocked by an open question use the **working assumption** until it's answered. Don't mark those rows passed or failed against the assumption alone. When a question is answered, set its status to *Answered*, note who answered and where, replace the working assumption with the real value, and re-base the affected rows.

### Requirement gaps (from the test cases)

| ID | Question (short form) | Working assumption until answered | Rows affected | Status |
|----|-----------------------|-----------------------------------|---------------|--------|
| G1 | Min and max length of Issuer Name; cap vs error at max+1 | Min 1, max 100 characters | TD-07 – TD-11 | Open |
| G2 | Is the duplicate check case-insensitive? | Case-insensitive: `TEST ISSUER EXISTING` is a duplicate | TD-19 | Open |
| G3 | Is the name trimmed (including non-breaking spaces, tabs, line feeds) before saving and before the duplicate check? | Whitespace-only names count as empty (`CLAUDE.md` form rule). Trimming of names with real text is TBD | TD-16, TD-20, TD-21, TD-45, TD-46 | Open |
| G4 | Allowed characters; are disallowed ones rejected or escaped? | Script never runs, and the name is either rejected or stored as escaped text | TD-22, TD-30, TD-31 | Open |
| G5 | Exact text of every error and success message | Check that a message appears, not its wording | Every row with "TBD – clarify" in the Message column | Open |
| G6 | Validation timing (blur / change / submit), and is it also server-side? | An invalid name blocks submit before any API call. If validation is server-only, the expected result becomes "API 400" | TD-11, TD-14 – TD-16, TD-23, TD-45, TD-46 | Open |
| G7 | Fallback for an issuer with no logo | None. Check only that both places show the same fallback | TD-03 | Open |
| G8 | How "immediately available" works; do other tabs or users see it without a refresh? | Visible in the same tab without a manual reload | TD-39 | Open |
| G9 | Is name uniqueness enforced at the database level? | Yes, so exactly one of two simultaneous requests succeeds | TD-38 | Open |
| G10 | Create-issuer API endpoint and response contract | 201 create, 400 validation, 401 no token or expired session, 403 wrong role, 409 duplicate, 413/415 file size/type | TD-17, TD-34, TD-35, TD-40 | Open |
| G11 | Do roles besides L&D and Super Admin (PMT, HR) have access? | No. PMT stays unconfirmed per `CLAUDE.md` | TD-33 – TD-35 | Open |
| G12 | Restore name and logo after re-login following session expiry? | None. Expected result is TBD | TD-40 | Open |

### Data-level questions (new in this matrix)

| ID | Question | Working assumption until answered | Rows affected | Status |
|----|----------|-----------------------------------|---------------|--------|
| D1 | Is `.jpeg` accepted as "JPG"? Are upper-case extensions (`.PNG`, `.JPG`) accepted? | None. Expected result is TBD | TD-25, TD-41, TD-42 | Open |
| D2 | Is 2 MB 2,097,152 bytes or 2,000,000 bytes? | 2,097,152 (binary). Run TD-44 first: if a 2,000,001-byte file is rejected, the app uses 2,000,000, and TD-12 – TD-14 move to 1,999,999 / 2,000,000 / 2,000,001. The team should still confirm which one is intended | TD-12 – TD-14, TD-44 | Open |
| D3 | Is file type checked by content (MIME / magic bytes) on the server, or only by extension? | Checked by content, server-side | TD-26, TD-32 | Open |
| D4 | What happens with several files dropped at once, a 0-byte file, or a corrupt image? | None. Expected result is TBD, but never 2 logos attached and never a broken-image icon | TD-27, TD-28, TD-43 | Open |
| D5 | Are there image-dimension or aspect-ratio rules? Is the logo resized or cropped? | None | Not yet in the matrix | Open |
