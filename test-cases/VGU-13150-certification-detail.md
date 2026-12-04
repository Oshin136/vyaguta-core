# VGU-13150 — Certification Detail (Holders) Test Scenarios

**Ticket:** VGU-13150  
**Summary:** As an L&D user, I want to view detailed holder statuses for a specific certification so that I can monitor progress, expirations, and mandatory compliance  
**Status:** In QA | **Priority:** Medium | **Parent:** VGU-13148 (L&D - Certifications Phase II)  
**Figma:** linked in the ticket (node 4903-51733) — **not reviewed**: Figma isn't connected here and no frames were attached. Every layout detail below is from the AC text and the QA answers only.  
**Related:** VGU-13149 (Certifications page — the list this page opens from)

---

## AC Review

*Step 2 of `workflows/requirement-to-test-workflow.md`. Stated lines quote the ticket. Implied lines are **not requirements**; the QA answers below come from the tester, not from the AC (basis not stated: Figma, the running app or the product owner), so they are labelled **QA answer** and are not promoted to requirements. Whatever they leave open goes to step 3.*

### Stated behaviour

| # | Behaviour (one sentence) | Quote from the ticket |
|---|--------------------------|-----------------------|
| S1 | Clicking a certification row on the main Certifications page opens that certification's detail page | "Clicking a certification row opens its detail page" (AC 1); "Clicking any certification row on the main Certifications page navigates to its dedicated detail view" (description) |
| S2 | The detail page has a Back button, the issuer icon and the certification title | "with a **Back** button, issuer icon, and certification title" (AC 1) |
| S3 | Summary cards show a count for each of six statuses | "Top summary cards display counts for **All**, **Certified**, **In progress**, **Expiring Soon**, **Overdue**, and **Expired**" (AC 2) |
| S4 | Clicking a summary card filters the table by that status | "act as quick status filters when clicked" (AC 2) |
| S5 | The table shows eight columns | "Table displays: **SN.**, **Name** (with avatar and designation), **Email Address**, **Requirement** (_Mandatory_ / _Recommended_), **Status**, **Deadline date**, **Certified Date**, and **Expiry Date**" (AC 3) |
| S6 | The table lists the users assigned to the certification (holders) | "a filterable table of all assigned users/holders" (description) |
| S7 | Search works on Name or Designation | "Supports searching by **Name** or **Designation**" (AC 4) |
| S8 | Filters exist for Designation, Area and Requirement, with Apply Filter and Reset actions | "filtering by **Designation**, **Area**, and **Requirement** using **Apply Filter** and **Reset** actions" (AC 4) |
| S9 | A count in the form "Showing X of X" is shown above the table and is accurate | "Displays accurate `"Showing X of X"` count above the table" (AC 5) |
| S10 | The page is for L&D users (stated in the story only, not in any AC) | "As an L&D user, I want to view detailed holder statuses" (story) |

### Implied behaviour — with QA answers

| # | Implied behaviour | QA answer | Still unanswered (→ step 3) |
|---|-------------------|-----------|-----------------------------|
| I1 | Super Admin can open the page; Employee and other roles cannot | Confirmed. A blocked user does **not see the tab** and **cannot open the page from the URL**. The URL shows the same "Oops, we cannot find anything for you…" page as I16. A signed-in user without the role should get **403** (QA answer, corrected from 401) | The AC gives no status, so 403 stays *assumed* until a run confirms it. No session and invalid or expired token: 401 assumed (`CLAUDE.md` rule 1) |
| I2 | A summary card shows as selected after a click, and a second click clears it | A second click does **not** clear the selection. The user gets back to the unfiltered list by clicking the **All** card | — |
| I3 | Card counts stay fixed to all holders when search or filters are applied | **Not fixed:** the filters apply to the card counts as well, and the counts follow the **search text** too | — (selecting a card does **not** change the other cards: only the list data changes. The counts change only with search and filters) |
| I4 | A card filter, search and the three filters combine (AND) | Confirmed. **Apply Filter keeps** the selected card and the search text. **Reset clears the filters and the search text but keeps the selected card**, so the table returns to that card's initial list. *This corrects the earlier answer that Reset clears the selected card* | — (confirmed by QA: after Reset the card stays selected and the table shows that card's full list) |
| I5 | The five status cards are mutually exclusive and add up to All | ~~Confirmed~~ **Corrected 2026-12-03 (G15):** the Certified card includes Expiring Soon on purpose, so the cards do not add up to All; Expired is separate | The definition of each status. **Skipped by QA for now** — stays an open gap |
| I6 | Overdue relates to the Deadline date, Expiring Soon to the Expiry date, with some threshold | Confirmed | The Expiring Soon threshold (days) and the exact Overdue rule. **Skipped by QA for now** — stays an open gap |
| I7 | The Status column uses the same labels as the cards | Confirmed | — |
| I8 | "Showing X of X": first X is the rows shown, second X the total | Confirmed. The second X is the **filtered total**, and the table **has pagination** | Page size is **40 by default**, with the other options **10, 15 and 20**. Pagination controls are **First, Previous, Next, Last**. The first X is the **count of rows shown on the current page** |
| I9 | Search is partial-match and case-insensitive; it applies on typing or on Enter | Applies **on typing**; search is **partial-match and case-insensitive** | — |
| I10 | Filter options come from the holders' real Designation / Area values; one or several can be picked | Options are **all available** Designation and Area values; **several values** can be picked | **All three filters are multi-select**. Option order is **fixed**, as it comes from the database by id |
| I11 | Certified Date and Expiry Date are empty (placeholder shown) for holders who haven't certified; Deadline is empty for Recommended holders | "Data are shown as inserted". An empty date cell shows **"-"**. Dates show as **"Dec 3, 2026"** | — |
| I12 | Requirement (Mandatory / Recommended) is per holder, not per certification | Per holder | — |
| I13 | Back returns to the Certifications page, with its search/filter state kept or reset | Filters are **reset** | Back goes to the **Certifications page** |
| I14 | Loading, empty (no holders) and no-match states exist | Confirmed. The text is **"no data to show"** | The loading state shows **only a loading icon**, no text. The empty (no holders) and no-match states **both** use "no data to show" |
| I15 | The page supports "monitoring mandatory compliance" with a mandatory-specific view or count | **Not needed** — removed from scope (see X3) | — |
| I16 | The detail page URL is unique per certification and opens on direct entry | Confirmed. A URL for a certification that doesn't exist shows: "Oops, we cannot find anything for you. We are sorry as we don't have anything worth your time here. Please go back!" | The API call behind it returns **404** (QA answer; *assumed* until a run confirms it) |

### Contradictions and mismatches

| # | Mismatch | Sources | QA answer |
|---|----------|---------|-----------|
| X1 | **Area** is a filter, but the table has no Area column, so the Area value of a row can't be seen | AC 4 vs AC 3 | Confirmed as a mismatch, and **intended** (QA answer): Area is a filter only |
| X2 | The description calls the rows "assigned users/holders", but the cards include In progress, Overdue and Expired, so "holder" seems to mean anyone assigned, and what the **All** card counts was unclear | Description (S6) vs AC 2 (S3) | Resolved: the rows are assigned users who have **different statuses**, and All counts them all |
| X3 | The story's purpose says "monitor … mandatory compliance", but no AC gives a mandatory-compliance measure | Story vs AC 1 – 5 | Resolved: it only means the user can **view** the Requirement of each holder; nothing extra to test |

No contradiction with a linked ticket could be checked: the ticket has **no issue links** (VGU-13149 is related only by the description's mention of the main Certifications page).

*Nothing above has been added to the AC. What is still open is logged below as gaps.*

---

## Risks

*Step 4 of `workflows/requirement-to-test-workflow.md`: listed by AI area by area (4a); **rated by QA (4b)** — AI suggested the ratings and QA accepted them all. Priority from the workflow grid. Covered by is filled in step 5. QA answers are cited as `I`/`X` numbers from the AC Review.*

| ID | Risk | Area | Affects | Source | Impact | Likelihood | Priority | Covered by |
|----|------|------|---------|--------|--------|------------|----------|------------|
| R1 | A non-authorised role (Employee) sees the Certifications tab or the detail page | Access | Employee, any role without access | S10, I1 | High | Low | **P1** | 1.1, 1.2, 1.3 |
| R2 | A blocked role opens the page by direct URL and sees holder data instead of the "Oops, we cannot find anything for you" page | Access | Employee | I1 | High | Medium | **P0** | 1.4 |
| R3 | The holders API returns data with no session, or with an invalid or expired token | Access | Anyone calling the API | I1, `CLAUDE.md` rule 1 | High | Low | **P1** | 1.5, 1.6, 1.7 |
| R4 | A signed-in user without the role gets holder data from the API, or a status other than the expected 403 | Access | Employee | I1, G6 | High | Medium | **P0** | 1.8 |
| R5 | Search mishandles odd input (whitespace-only, special characters, very long text) and the list breaks or shows wrong rows | Validation | L&D, Super Admin | S7, I9 | Low | Medium | **P2** | 5.7, 5.8, 5.12 |
| R6 | Search misses partial or different-case matches, or searches only Name or only Designation | Validation | L&D, Super Admin | S7, I9 | Medium | Medium | **P1** | 5.1 – 5.4 |
| R7 | Multi-select filters combine wrongly, inside one filter or across Designation, Area and Requirement | Validation | L&D, Super Admin | S8, I4, I10, G11 | Medium | High | **P1** | 6.3, 6.4, 6.5, 6.6, 6.12 |
| R8 | Card, search and filters together give a list that disagrees with the counts | Validation | L&D, Super Admin | S4, I3, I4 | Medium | High | **P1** | 6.10, 3.8, 3.9 |
| R9 | Card counts don't match the rows in the table, or the five status cards don't add up to All | Data integrity | L&D, Super Admin | S3, I3, I5 | Medium | High | **P1** | 3.2, 3.3, 3.7 |
| R10 | A holder's Status is wrong (for example Expiring Soon or Overdue worked out from the wrong date) | Data integrity | L&D, Super Admin | S3, S5, I6, G1 | High | High | **P0** | 3.10 |
| R11 | "Showing X of X" is wrong on a page, after filters, or after changing the page size | Data integrity | L&D, Super Admin | S9, I8 | Medium | Medium | **P1** | 5.10, 7.4, 7.5 |
| R12 | Pagination loses or repeats rows across pages, SN. restarts or skips, or a page-size change breaks the list | Data integrity | L&D, Super Admin | I8, G4, G5 | Medium | High | **P1** | 7.1, 7.2, 7.3, 7.6, 7.7 |
| R13 | Dates, empty dates or Requirement are shown wrong (no "-", wrong format, Mandatory and Recommended swapped) | Data integrity | L&D, Super Admin | S5, I11, I12 | Medium | Low | **P2** | 4.3, 4.4, 4.5, 4.9, 4.10, 4.11 |
| R14 | Reset clears the selected card, or doesn't clear the filters and search text; Apply Filter drops the card or the search text | Data integrity | L&D, Super Admin | I4 | Low | Medium | **P2** | 6.8, 6.9 |
| R15 | Holder counts disagree with Holders, Expiring Soon and Overdue on the Certifications page (VGU-13149) | Integration | L&D, Super Admin | S1, S3, VGU-13149 | Medium | Medium | **P1** | 9.1 |
| R16 | Clicking a row opens the wrong certification, or the issuer icon or title doesn't match it | Integration | L&D, Super Admin | S1, S2 | High | Low | **P1** | 2.1, 2.2 |
| R17 | Back goes to the wrong page, or leaves the filters in place | Integration | L&D, Super Admin | S2, I13 | Low | Low | **P2** | 2.3, 2.4 |
| R18 | A script in a holder's name, designation or email, or in the search text, runs when it is shown | Security | L&D, Super Admin, other viewers | S5, S7 | High | Low | **P1** | 4.8, 5.9 |
| R19 | Fast typing or quick card clicks show an older response's list or counts | Concurrency | L&D, Super Admin | I9, S4 | Medium | Medium | **P1** | 5.11 |
| R20 | When loading the holders fails, the page is blank or broken with no message | Error & recovery | L&D, Super Admin | G8 | Medium | High | **P1** | 8.4, 8.8 |
| R21 | An expired session on the page doesn't send the user to sign-in, or the page keeps showing holder data | Error & recovery | L&D, Super Admin | I1, R3 | Medium | Low | **P2** | 8.5 |
| R22 | A certification that doesn't exist shows the wrong page or crashes, or the API returns a status other than 404 | Error & recovery | L&D, Super Admin | I16, G7 | Low | Medium | **P2** | 8.6, 8.7 |
| R23 | The loading icon never clears, or the table flashes "no data to show" while loading | Error & recovery | L&D, Super Admin | I14 | Low | Medium | **P2** | 8.1, 8.2 |
| R24 | Status definitions are unknown, so wrong counts and statuses can't be spotted | Gaps | Test design | G1 | High | High | **P0** | 3.10 |
| R25 | It's unknown whether the table returns to page 1 after a change, so a user can be left on an empty later page | Gaps | L&D, Super Admin | G5 | Medium | High | **P1** | 7.8 |
| R26 | The QA answers are not confirmed by the team, so tests may check the wrong behaviour | Gaps | Test design | G9 | Medium | High | **P1** | 3.5, 3.7, 6.9 |

**Areas skipped:** *ownership / changing an ID to reach another user's record* — the page lists other people's data by design and the AC gives no ownership rule, so the test is skipped (`CLAUDE.md` rule 1). *Form validation, file upload, CRUD* — the page has no form, upload, create, edit or delete (`CLAUDE.md` rule 2).

---

## Scenarios

*Step 5 — AI draft. Step 6 so far: an AI second review (Haiku) was applied in full; **QA's own row-by-row review and approval are still pending**. Expected results come from the AC (S), the QA answers (I, X — marked "QA answer"), or are blocked by a gap (Gn). "Holders endpoint" = the API call behind the page; it isn't in the API pack yet and gets its `E` number when captured (stage 4). 401 (no session), 403 and 404 were seen on QA in API runs 1 and 5 (not stated in the AC); the invalid / expired token statuses are still *assumed*.*

### 1. Role-Based Access Control

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 1.1 | L&D opens the detail page | Log in as L&D → Learning & Development → Certifications → click a certification row | The detail page for that certification opens and shows its holders |
| 1.2 | Super Admin opens the detail page | Log in as Super Admin → same path as 1.1 | The detail page opens and shows its holders |
| 1.3 | Employee does not see the tab | Log in as Employee → open the menu | No Certifications tab is shown (QA answer) |
| 1.4 | Employee blocked by direct URL | Log in as Employee → paste the detail page URL of an existing certification | The page "Oops, we cannot find anything for you. We are sorry as we don't have anything worth your time here. Please go back!" is shown; no holder data, no table, no cards (QA answer) **(blocked by G16: the real page showed "Access Denied")** |
| 1.5 | API with no session | Call the holders endpoint with no Authorization header | Status 401 (seen on QA, API runs 1 and 5; not a stated requirement); the body has no holder data |
| 1.6 | API with an invalid token | Call the holders endpoint with a malformed token | Status 401 (assumed); the body has no holder data |
| 1.7 | API with an expired token | Call the holders endpoint with an expired token | Status 401 (assumed); the body has no holder data |
| 1.8 | API as a signed-in Employee | Call the holders endpoint with an Employee token | Status 403 (QA answer; seen on QA, API runs 1 and 5; G6 still open on the AC); the body has no holder data |
| 1.9 | API as L&D | Call the holders endpoint with an L&D token for an existing certification | Status 200 (assumed); the body lists that certification's holders |
| 1.10 | API as Super Admin | Same as 1.9 with a Super Admin token | Status 200 (assumed); the body lists that certification's holders |

### 2. Navigation & Header

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 2.1 | Row click opens the right certification | As L&D, click the row of certification A | The page title is A's title, the issuer icon is A's issuer's, and a Back button is shown |
| 2.2 | A second certification opens its own page | Back → click the row of certification B | The title and issuer icon are B's, not A's |
| 2.3 | Back returns to the Certifications page | On the detail page click Back | The Certifications page opens (QA answer) |
| 2.4 | Filters are reset after Back | Type a search, pick a filter and a card → Back → open the same certification again | The search box is empty and no filter is selected (QA answer); which card is selected is not stated (blocked by G13) |
| 2.5 | Direct URL as L&D | As L&D paste the detail page URL of an existing certification | The detail page opens with the same title and holders as 2.1 |

### 3. Summary Cards

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 3.1 | Six cards shown | Open a certification with holders | Cards labelled All, Certified, In progress, Expiring Soon, Overdue and Expired are shown, each with a number |
| 3.2 | Counts equal the real number of holders | Compare each card with the holders endpoint's holders grouped by status | Each card's number equals the number of holders with that status; All equals the total |
| 3.3 | The Certified card includes Expiring Soon | Compare the Certified, Expiring Soon and Expired cards with the table: click Certified, then Expiring Soon | The Certified rows include every Expiring Soon row; Expired holders are not in Certified; so Certified + In progress + Expiring Soon + Overdue + Expired is **more** than All by the Expiring Soon count (QA answer, G15) |
| 3.4 | A status card filters the table | Click Overdue (repeat for each status card) | Every row's Status is Overdue; the Overdue card shows as selected; "Showing X of X" matches the filtered total (QA answer) |
| 3.5 | A second click does not clear the card | Click Overdue twice | Overdue stays selected and the table stays filtered (QA answer) |
| 3.6 | The All card returns the full list | Select Overdue → click All | All is selected and the table shows every holder (QA answer) |
| 3.7 | Other cards do not change on a card click | Note all six counts → click Overdue | The other five counts are unchanged; only the table rows change (QA answer) |
| 3.8 | Counts follow the search text | Type a name that matches some holders | The six counts show the numbers for matching holders only (QA answer) |
| 3.9 | Counts follow the filters | Apply a Designation filter | The six counts show the numbers for holders with that designation (QA answer) |
| 3.10 | A holder's Status agrees with their dates | For one holder per status compare Status with Deadline and Expiry dates | Every Overdue holder has a Deadline date and every Expiring Soon holder has an Expiry date, not "-" (QA answer: Overdue relates to the Deadline, Expiring Soon to the Expiry). Whether each date is before or after today, the Expiring Soon threshold and the Expired rule: blocked by G1 |

### 4. Table Display

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 4.1 | Seven columns shown | Open a certification with holders | Columns SN., Name, Requirement, Status, Deadline date, Certified Date and Expiry Date are shown; there is no Email Address column **(G18, answered by QA 2026-12-04: not a defect; AC 3 lists eight)** |
| 4.2 | Name cell content | Look at the Name cells | Each shows an avatar, the name and the designation |
| 4.3 | Requirement is per holder | Compare the Requirement column with the holders endpoint | Each row shows Mandatory or Recommended (**G17: the page also shows "Self"**) and equals the endpoint's value for that holder (QA answer: per holder) |
| 4.4 | Date format | Look at a holder with dates | Deadline date, Certified Date and Expiry Date each show as "Mmm D, YYYY", for example Dec 3, 2026 (QA answer) |
| 4.5 | Empty date | Look at a holder with no Certified Date | The cell shows "-" (QA answer) |
| 4.6 | Rows match the real holders on the first page | Compare the rows on the first page with the first rows of the holders endpoint | The same holders appear on that page, none missing or extra (all pages together: 7.6) |
| 4.7 | Row order | Compare the order of rows with the holders endpoint | Rows are in the order they were inserted, by id (QA answer; G9 open) |
| 4.8 | HTML in a name is shown as text | Open a certification with a holder whose name or designation contains `<b>x</b>` (only if such a record exists) | The characters are shown as text and are not rendered or run. If no such record exists, the scenario is recorded as not run, not passed (data: test-data matrix, step 8) |
| 4.9 | ~~Email Address values~~ **Removed (G18, QA 2026-12-04):** no Email Address column on the page | — | Not run; the email values stay checked through the holders API tests only |
| 4.10 | Empty Expiry Date | Look at a holder with no Expiry Date | The cell shows "-" (QA answer) |
| 4.11 | Empty Deadline date | Look at a holder with no Deadline date | The cell shows "-" (QA answer) |

### 5. Search

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 5.1 | Search by exact name | Type a full holder name | Only rows with that name are shown |
| 5.2 | Search by part of a name | Type the first three letters of a name | Every row whose name contains those letters is shown (QA answer) |
| 5.3 | Search by designation | Type a designation | Rows with that designation are shown |
| 5.4 | Search ignores case | Type a name in capitals, then in lower case | The same rows are shown both times (QA answer) |
| 5.5 | Search runs while typing | Type a name without pressing Enter | The table updates as you type (QA answer) |
| 5.6 | Clearing search restores the list | Type a name → delete the text | All rows for the selected card and filters are shown again (QA answer) |
| 5.7 | Whitespace-only search | Type three spaces | Result not defined (blocked by G12) |
| 5.8 | Special characters in search | Type `%`, `_`, `'` and `\` one at a time | No server error (no 5xx) and no uncaught page error; how each character is matched: blocked by G12 |
| 5.9 | Script in the search box | Type `<script>alert(1)</script>` | No script runs and no alert appears. The list then shows "no data to show" (QA answer), unless a firewall blocks the request first (VGU-13148 N7); that is recorded as a block, not as a pass of the list check |
| 5.10 | Search with no match | Type text no holder matches | The table shows "no data to show"; the count shows "Showing 0 of 0" (QA answer) |
| 5.11 | Fast typing shows the final result | On a slow network type a name quickly | The table and counts match the final text only; an older response does not replace them |
| 5.12 | Very long search text | Paste a text of several hundred characters into the search box | No server error (no 5xx) and no uncaught page error; the longest allowed text and whether it is cut: blocked by G12 |

### 6. Filters

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 6.1 | Filter controls shown | Open the filters | Designation, Area and Requirement filters are shown with Apply Filter and Reset |
| 6.2 | Option lists | Open each filter | The options are all available values, in a fixed order by id (QA answer) |
| 6.3 | Several values in one filter | Pick two Designations → Apply Filter | Either rows with either of the two Designations, or no rows; which one applies: blocked by G11 |
| 6.4 | Area filter | Pick one Area → Apply Filter | Only holders in that Area are shown; checked against the holders endpoint because the table has no Area column (QA answer) |
| 6.5 | Requirement filter | Pick Mandatory → Apply Filter; then Recommended; then both | Only Mandatory rows, then only Recommended rows; with both picked: all rows if matching is OR, no rows if AND (blocked by G11) |
| 6.6 | Filters across fields | Pick one Designation and one Requirement → Apply Filter | Every row has that Designation and that Requirement: the filters combine with AND (QA answer) |
| 6.7 | Options picked but not applied | Pick options without clicking Apply Filter | The table and counts do not change |
| 6.8 | Apply Filter keeps card and search | Select Overdue, type a name → Apply Filter | Overdue stays selected and the search text stays (QA answer) |
| 6.9 | Reset | Select Overdue, type a name, pick filters → Reset | Filters and search text are cleared; Overdue stays selected and the table shows its full list (QA answer) |
| 6.10 | Card, search and filters together | Select a card, type a name, apply a filter | Every row meets all three; the counts and "Showing X of X" agree with the rows (QA answer) |
| 6.11 | Filter with no match | Pick filters no holder matches → Apply Filter | The table shows "no data to show"; the count shows "Showing 0 of 0" (QA answer) |
| 6.12 | One Designation | Pick one Designation → Apply Filter | Every row shows that Designation; the six counts and "Showing X of X" follow the filtered list (QA answer) |

### 7. Pagination & Count

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 7.1 | Default page size | Open a certification with more than 40 holders (seed data: test-data matrix, step 8) | The first page shows 40 rows (QA answer). If no such certification exists, the scenario is recorded as not run, not passed |
| 7.2 | Page-size options | Choose 10, then 15, then 20 | The page shows that many rows each time (QA answer) |
| 7.3 | Pagination controls | Click Next, Last, Previous, then First | Next shows page 2; Last shows the last page; Previous goes back one page; First shows page 1 (QA answer: the four controls) |
| 7.4 | "Showing X of X" on each page | Go through all pages of 95 holders at size 40 | Shows "Showing 40 of 95", "Showing 40 of 95", "Showing 15 of 95": the first X is the rows on the page, the second the filtered total (QA answer) |
| 7.5 | The count follows search and filters | Type a name or apply a filter | The second X equals the number of matching holders (QA answer) |
| 7.6 | No rows lost or repeated | Read every page | Together the pages hold every holder once |
| 7.7 | SN. continues across pages | Open page 2 at size 40 | The first row's SN. is 41, not 1 (QA answer) |
| 7.8 | Page after a change | Go to page 3 → search, filter, click a card, Reset, and change the page size, one at a time | After each change the table shows rows from the changed list, never "no data to show" while that list has rows; the page number after each change: blocked by G5 |

### 8. States & Errors

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 8.1 | Loading state | Open the page on a throttled network | Only a loading icon is shown, with no text (QA answer) |
| 8.2 | Loading ends cleanly | Watch the page until data arrives | The icon disappears; the table never shows "no data to show" before the data arrives |
| 8.3 | Certification with no holders | Open a certification that has no holders (if one exists) | "no data to show" is shown (QA answer) and the count shows "Showing 0 of 0" (QA answer). The card numbers are not checked here (not stated). If no such certification exists, the scenario is recorded as not run, not passed |
| 8.4 | Loading the holders fails | Go offline or force a server error, then open the page | No uncaught page error and no holder rows are shown; the message or screen shown: blocked by G8 |
| 8.5 | Session expires on the page | Let the session expire → click a card | No holder data is shown after the session expires and there is no uncaught page error; whether the user is sent to sign-in: blocked by G8 |
| 8.6 | Certification that doesn't exist | As L&D paste a detail URL with an id that doesn't exist | The "Oops, we cannot find anything for you…" page is shown (QA answer) **(blocked by G19: the real page showed the detail layout with six zero cards)** |
| 8.7 | API for a certification that doesn't exist | Call the holders endpoint with an id that doesn't exist, as L&D | Status 404 (QA answer; seen on QA, API runs 1 and 5; G7 still open on the AC); no holder data |
| 8.8 | Search or Apply Filter request fails | Go offline → type a name; then pick a filter → Apply Filter | The typed search text and the picked filters stay as entered and the page does not crash (`CLAUDE.md` rule 4); the error message: blocked by G8 |

### 9. Integration

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| 9.1 | Counts match the Certifications page | Note Holders, Expiring Soon and Overdue for a certification on the Certifications page (VGU-13149) → open its detail page | The All card equals Holders (blocked by G14); the Expiring Soon and Overdue cards equal the page's Expiring Soon and Overdue (blocked by G1: both depend on the status rules) |

---

## Open Questions / Gaps

*Step 3. Logged from the AC Review; each says which behaviour it blocks. **Affected test cases** filled in step 5. Gaps G11 – G21 were found after the first Jira draft. Status: see each row (answered ones say so); none posted on Jira yet.*

| # | Question | Blocks | Affected test cases |
|---|----------|--------|---------------------|
| G1 | What defines each status (Certified, In progress, Expiring Soon, Overdue, Expired), and how many days before expiry counts as "Expiring Soon"? *(QA chose to skip this for now)* | Card counts, the Status column, any status-based expected result | 3.10, 9.1 |
| G2 | In "Showing X of X", is the first X the rows on the current page or all rows that match? (The second X is the filtered total.) **Answered (QA): the first X is the number of rows shown on the current page.** | The count on page 2 and on the last page | 7.4 |
| G3 | In what order are the Designation, Area and Requirement options listed? **Answered (QA): a fixed order, from the database by id.** | Filter option lists | 6.2 |
| G4 | In what order are the table rows shown by default, and does SN. restart on each page or continue? **Answered (QA): the order the rows were inserted in the database; SN. continues across pages and does not restart.** | Row order, SN. values on pages 2+ | 4.7, 7.7 |
| G5 | After a search, filter, card click, Reset or page-size change, does the table go back to page 1? **Partly answered (QA): Reset clears the filters and search text but keeps the selected card. Still open: whether the table returns to page 1 after each action.** | Pagination results after any change to the list | 7.8 |
| G6 | Which status does a signed-in user without the role get from the holders API: 403 (QA answer) or another? The AC gives none. *403 seen on QA in API runs 1 and 5 (pack §7); the AC still gives none* | API access test for Employee | 1.8 |
| G7 | Which status does the holders API return for a certification that doesn't exist: 404 (QA answer)? The AC gives none. *404 seen on QA in API runs 1 and 5 (pack §7); the AC still gives none* | Not-found test (UI and API) | 8.6, 8.7 |
| G8 | What does the page show when loading the holders fails (network or server error), or when the session expires while the page is open? | Failure-state test | 8.4, 8.5, 8.8 |
| G9 | Do the product owner or developers confirm the QA answers in the AC Review (I1 – I16, X1 – X3)? They come from QA, not from the ticket. **Source recorded (QA): the answers are QA's own; the team has not confirmed them, so this stays open** | Every expected result that cites a QA answer | All results marked "QA answer" |
| G10 | Area is a filter, but the table has no Area column (X1): is that intended? **Answered (QA): intended.** | Checking the Area filter results on screen | 6.4 |
| G11 | With several values picked in one filter, does a holder match any of them (OR) or all of them (AND)? And do the three filters combine with AND? *(found while listing risks, step 4)* | Multi-select filter results | 6.3, 6.5 |
| G12 | What should a whitespace-only search do? Are special characters (`%`, `_`, quotes, backslash) matched literally? What is the longest search text allowed? *(found while writing scenarios, step 5)* | Search edge cases | 5.7, 5.8, 5.12 |
| G13 | After Back and reopening the same certification, which card is selected? *(found in the second review, step 6)* | Navigation state | 2.4 |
| G14 | On the Certifications page, does the Holders number equal the All card on the detail page (everyone assigned)? *(found in the second review, step 6)* | Cross-page count check | 9.1 |
| G15 | The QA answer says the five status cards add up to All, but the HAR capture (certification 21, 2026-12-03) shows Certified 33 including 2 Expiring Soon, with Expiring Soon 2 and Expired 2 (sum 37, All 35). Do Certified and Expiring Soon overlap on purpose? **Answered (QA, 2026-12-03): yes, the overlap is intended; the "adds up to All" answer is withdrawn.** *(found from the API capture; see VGU-13150 pack N3)* | Card counts, seed-dataset expected numbers (matrix updated: Certified 45) | 3.3, 9.1 |
| G16 | As Employee, the direct URL of a detail page showed "Access Denied — You don't have permission to access the requested page." with a "Go to dashboard" button. The QA answer (I1, 1.4) says the "Oops, we cannot find anything for you…" page. Which is intended? *(found while writing UI tests, 2026-12-03, one run as the test Employee)* | Refused state for Employee | 1.4 |
| G17 | The Requirement filter offers three values (Mandatory, Recommended, Self) and the table shows "Self" for holders in the capture, but the test cases and matrix assume two. What does Self mean, and does Recommended still split the seed holders as the matrix says? *(found while writing UI tests)* | Requirement column and filter | 4.3, 6.5, 6.6 |
| G18 | The table on the real page has seven columns (SN., Name, Requirement, Status, Deadline date, Certified Date, Expiry Date); there is no Email Address column, although the test cases list eight (AC). **Answered (QA, 2026-12-04): not a defect; the page is right and AC 3 (S5) is out of date, so the eight-column quote in S5 no longer applies.** The search box still says "Search by Name, Email, Designation" (see G21). *(found while writing UI tests)* | Table columns, email values | 4.1, 4.9 |
| G19 | As L&D, the detail URL of an id that no certification uses showed the detail layout with six cards at 0, not the "Oops" page of the QA answer (the API returned 404 for the same id, API-77). Is that intended? *(found while writing UI tests, one run)* | Not-found UI | 8.6 |
| G20 | Should inactive designations appear in the Designation filter? **Answered (QA, 2026-12-04): no, inactive designations must not show.** Checked by DB-02: the table has 495 designations (491 active, 4 inactive) and the filter lists the 491. *(found while writing DB-02)* | Filter option lists | 6.2 |
| G21 | Is Email a search field? AC 4 allows search by Name or Designation, but the search box reads "Search by Name, Email, Designation". *(found in the governance review, 2026-12-04, from G18's note)* | Search by email | 5.x (email search) |

**Blocked results:** wherever an expected result depends on a gap, the scenario will say "(blocked by Gn)" rather than guess.

---

**Total: 77 scenarios** (sections 1 – 9), 26 risks, 21 gaps (G1 – G21; answered by QA: G2, G3, G4, G10, G15, G18, G20; the rest open; G11 – G20 were added after the approval below).

**Approval:** approved **for now** by QA on 2026-12-03 (workflow step 7). Not a full sign-off: QA did not do the row-by-row review of step 6 — an AI second review (Haiku) was applied instead — and the gaps still open are G1, G5, G6, G7, G8, G9, G11 – G14 G16, G17, G19 and G21 (G11 – G21 were added after this approval), so scenarios blocked by them cannot be run to a result yet. Re-read and re-confirm before relying on this file for automation or for the summary.
