# VGU-13150 — Certification Detail (Holders): Test Data Matrix

**Ticket:** VGU-13150 — As an L&D user, I want to view detailed holder statuses for a specific certification so that I can monitor progress, expirations, and mandatory compliance.
**Source of rules:** `test-cases/VGU-13150-certification-detail.md` + `CLAUDE.md` role definitions.
**Traceability:** The **TC Ref** column links each row to scenario IDs in the test-case file. `—` = a matrix-only row with no matching test case.
**Open questions:** Requirement gaps (G1 – G21) live in the test-case file. This file adds only data-level questions (D1 – D3). Both are listed with their working assumptions in §C.

> **Status:** AI draft built from the scenarios *before* they were approved. The scenarios are now approved **for now** (QA, 2026-12-03, not a full sign-off: see the test-case file footer). If scenarios change, this matrix must change too. The matrix itself is not reviewed by QA yet.

---

## Input fields / parameters

This is a view page: no form, no upload, so `CLAUDE.md` rules 4 and 5 do not apply. The inputs are the role, the search box, the status cards, three filters, the page size and the data already in the system.

| # | Field | Type | Rules from AC | Not in AC (see §C) |
|---|-------|------|---------------|--------------------|
| F1 | **Role** (who acts) | Session / token | L&D (and Super Admin, per the story and `CLAUDE.md`) can view; Employee cannot (QA answer) | Status for a blocked role (G6); session expiry (G8) |
| F2 | **Search** (Name or Designation) | Text query | Supports searching by Name or Designation (AC 4) | Whitespace, special characters, longest text (G12) |
| F3 | **Summary card** (status filter) | Click | Cards All, Certified, In progress, Expiring Soon, Overdue, Expired act as quick status filters (AC 2) | Status definitions and the Expiring Soon threshold (G1) |
| F4 | **Designation filter** | Multi-select | Filter by Designation with Apply Filter and Reset (AC 4) | OR / AND inside one filter (G11); option order answered (G3) |
| F5 | **Area filter** | Multi-select | Filter by Area (AC 4); not a table column | Intended, answered (G10); OR / AND (G11) |
| F6 | **Requirement filter** | Multi-select | Mandatory / Recommended (AC 3, 4) | OR / AND (G11) |
| F7 | **Page size / page** | Select + controls | Pagination exists (QA answer): 40 by default, options 10, 15, 20; First, Previous, Next, Last | Page after a change (G5) |
| F8 | **Holders** (seed data) | Records | The table lists all assigned users (AC 3, description) | Who counts as a holder: answered (QA): everyone assigned |
| F9 | **Expiry and Deadline dates** (seed data) | Date | Drive Status and the date columns (AC 3) | Threshold and status rules (G1); timezone that decides "today" (D1) |
| F10 | **Data volume / network** (environment) | Environment | Loading icon only; "no data to show" when empty (QA answer) | Load failure (G8) |

### Partitions and boundaries per field

`D0` = the date the test runs (Nepal date, D1). `T` = Expiring Soon threshold in days: working assumption **T = 30** (G1; the API capture's expiring holders were about 4 – 5 months from expiry, pack VGU-13150 N5, capture date not checked, so T = 30 may be wrong). `H{nnn}` = holder number in seed dataset H.

| Field | Valid partitions | Invalid partitions | Boundary values |
|-------|------------------|--------------------|-----------------|
| Search | Exact name; part of a name; designation; mixed case; typing without Enter | No match; email text; whitespace-only (space, `{NBSP}`, `{TAB}`; `{LF}` cannot be typed in a one-line box, so it is not tested); `%` `_` `'` `\`; script; spaces around a name | `A{1000}` (G12); fast typing; clear |
| Card | Each of the six cards; All after another card | Clicking the selected card again | Other cards unchanged after a click |
| Designation / Area / Requirement | None; one; several; all values | Values that match nothing; filter picked but not applied | Several values in one filter (G11); filters combined with a card and search |
| Page size / page | 40, 10, 15, 20; First, Previous, Next, Last | — | 95 holders at size 40 (40 / 40 / 15); 1,000 holders; page 2 start SN. 41 |
| Dates | Far future (D0 + 365); within threshold; past; empty (`-`) | — | Expiry D0 + T + 1 / D0 + T / D0 + T − 1 / D0 / D0 − 1; Deadline D0 / D0 − 1 |
| Holders per certification | 0; 1; 95; 1,000 | — | 0 / 1 / 95 / 1,000 |
| Environment | Normal; slow network | Holders request fails; session expires | — |

### Notation

| Token | Meaning |
|-------|---------|
| `A{n}` | The letter `A` repeated *n* times. In Playwright: `'A'.repeat(n)` |
| `␣` | One ordinary space (U+0020), shown as `␣` so it is visible. Type a real space |
| `{NBSP}` | Non-breaking space, U+00A0 |
| `{TAB}` | Tab (U+0009) |
| `<EMPTY>` | The search box is empty |
| `<NONE>` | Nothing selected in that filter |
| `<N/A>` | The column does not apply to this row |
| `<NO TOKEN>` / `<INVALID TOKEN>` / `<EXPIRED TOKEN>` | Request sent with no token / a malformed token / an expired token |
| `D0`, `T`, `H{nnn}`, `C1` – `C12` | Test date; Expiring Soon threshold (30, G1); holder number; certifications in seed dataset H |

Expand the tokens to real values before typing or sending the data.

### Preconditions

Everything below must exist before the rows that use it are run. How to create it is environment setup and is not covered here. **No row in this matrix changes data**, so no write switch and no run order is needed.

| ID | Item | Type | Specification | Used by |
|----|------|------|---------------|---------|
| P1 | Seed dataset **H** | Seed records | Certifications C1 – C11 below, nothing else assumed | See §A "Data State" |
| P2 | One user per role | Environment | Active users with the L&D, Super Admin and Employee roles | All rows |
| P3 | Volume certification C12 | Seed records | One certification with exactly 1,000 holders | TD-64 |
| P4 | Slow network | Environment | A throttled network profile (for example "Slow 3G") | TD-38, TD-74 |
| P5 | Failing request | Environment | A way to make the holders request, and the search request, fail (for example Playwright request interception returning a server error) | TD-76, TD-77 |
| P6 | Token variants | Environment | A malformed token and an expired token | TD-06, TD-07, TD-11 |
| P8 | Unused certification id | Environment | An id that no certification uses | TD-78, TD-79 |
| P7 | Holders API | Environment | The holders call behind the page, captured with the L&D token (endpoint number added to the API pack when captured) | API rows |

**Seed dataset H.** The holders of **C1 ("Cert H")** are 95 users, numbered 001 – 095. Name `Holder {nnn}`, email `holder{nnn}@example.test`, placeholders: if real users must be used, map the rules below onto them.

| Rule | Holders |
|------|---------|
| Designation | `Desig-A` if n mod 3 = 1 (32 holders); `Desig-B` if n mod 3 = 2 (32); `Desig-C` if n mod 3 = 0 (31) |
| Area | `Area-1` for n ≤ 50 (50 holders); `Area-2` for n > 50 (45) |
| Requirement | `Mandatory` if n is odd (48); `Recommended` if n is even (47) |
| **Certified** (30) | 001 – 030: certified at D0 − 30, Expiry D0 + 365, Deadline D0 + 90 |
| **In progress** (25) | 031 – 055: not certified, Certified Date and Expiry Date empty, Deadline D0 + 90 |
| **Expiring Soon** (15) | 056 – 070: certified at D0 − 100, Expiry D0 + T − 1, Deadline D0 + 90 |
| **Overdue** (15) | 071 – 085: not certified, dates empty, Deadline D0 − 1 |
| **Expired** (10) | 086 – 095: certified at D0 − 400, Expiry D0 − 1, **no Deadline** |

The statuses above follow the working assumption for G1 (see §C). Deadline values are not asserted anywhere except the empty "-" and the date format (D2).

| Cert | Name | Holders |
|------|------|---------|
| C1 | `Cert H` | 95 holders as above |
| C2 | `Cert Empty` | 0 holders |
| C3 | `Cert HTML` | 1 holder named `<b>x</b> Holder`, designation `<i>y</i>` |
| C4 | `Cert One` | 1 holder, any status |
| C5 | `Cert Exp+T+1` | 1 certified holder, Expiry D0 + T + 1 |
| C6 | `Cert Exp+T` | 1 certified holder, Expiry D0 + T |
| C7 | `Cert Exp+T-1` | 1 certified holder, Expiry D0 + T − 1 |
| C8 | `Cert Exp0` | 1 certified holder, Expiry D0 |
| C9 | `Cert Exp-1` | 1 certified holder, Expiry D0 − 1 |
| C10 | `Cert Dl0` | 1 holder not certified, Deadline D0 |
| C11 | `Cert Dl-1` | 1 holder not certified, Deadline D0 − 1 |
| C12 | `Cert Big` | 1,000 holders |

---

## A. Test Data Matrix

| TD-ID | TC Ref | Scenario | Category | Role | Search Term | Card | Designation | Area | Requirement | Page Size | Data State | Expected Result | Expected Message / Status Code | Priority | Technique |
|-------|--------|----------|----------|------|-------------|------|-------------|------|-------------|-----------|------------|-----------------|-------------------------------|----------|-----------|
| TD-01 | 1.1, 1.9, 2.1, 2.5 | L&D opens Cert H (UI and API) | Role | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Page shows the title "Cert H", its issuer icon and a Back button; 40 rows; count "Showing 40 of 95". The holders API returns the same holders. | 200 | High | Rule |
| TD-02 | 1.2, 1.10 | Super Admin opens Cert H (UI and API) | Role | Super Admin | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Same as TD-01: 40 rows, "Showing 40 of 95"; the holders API returns the holders. | 200 | High | Rule |
| TD-03 | 1.3 | Employee looks for the Certifications tab | Role | Employee | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | No Certifications tab in the menu (QA answer). | `<N/A>` | High | Rule |
| TD-04 | 1.4 | Employee opens the Cert H URL directly | Role | Employee | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | **Blocked by G16:** the QA answer is the page "Oops, we cannot find anything for you. We are sorry as we don't have anything worth your time here. Please go back!"; on QA the Employee saw "Access Denied" instead. Until G16 is answered only "no cards, table or holder data" holds. | `<N/A>` | High | Rule |
| TD-05 | 1.5 | Holders API with no token | Role | `<NO TOKEN>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | No holder data in the response body. | 401 (seen on QA, API runs 1 and 5; not a stated requirement) | High | Rule |
| TD-06 | 1.6 | Holders API with an invalid token | Role | `<INVALID TOKEN>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | No holder data in the response body. | 401 (assumed) | High | Rule |
| TD-07 | 1.7 | Holders API with an expired token | Role | `<EXPIRED TOKEN>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | No holder data in the response body. | 401 (assumed) | High | Rule |
| TD-08 | 1.8 | Holders API called by a signed-in Employee | Role | Employee | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | H — C1 | No holder data in the response body. | 403 (seen on QA, API runs 1 and 5; QA answer; G6 open on the AC) | High | Rule |
| TD-09 | 2.2 | A second certification opens its own page | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 then C4 | After Back, clicking "Cert One" shows the title "Cert One" and its issuer icon, and its 1 holder; none of Cert H's data. | `<N/A>` | High | EP |
| TD-10 | 2.4 | Reopen after Back | Positive | L&D | `Holder 07`, then Back | Overdue, then Back | Desig-A, then Back | `<NONE>` | `<NONE>` | 40 | H — C1 | After Back and reopening Cert H: search box empty, no Designation / Area / Requirement selected (QA answer). Which card is selected: TBD – clarify (G13). | TBD – clarify (G13) | Medium | Rule |
| TD-11 | 8.5 | Session expires, then a card is clicked | Negative | L&D | `<EMPTY>` | Overdue | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1; session expired | No holder data is shown after the expiry and there is no uncaught page error; whether the user is sent to sign-in: TBD – clarify (G8). | TBD – clarify (G8) | Medium | Rule |
| TD-12 | 3.1, 3.2, 3.3 | Default card counts | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Cards read All 95, Certified 45, In progress 25, Expiring Soon 15, Overdue 15, Expired 10. The Certified card includes the Expiring Soon holders (QA answer, G15; seen in the API capture), so the cards do not add up to All: Certified excluding Expiring Soon is 30 and 30 + 25 + 15 + 15 + 10 = 95. Counts under the working assumption for G1. | `<N/A>` | High | EP |
| TD-13 | 3.4 | Click Certified | Positive | L&D | `<EMPTY>` | Certified | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 45 rows: Holder 001 – 030 (Certified) and 056 – 070 (Expiring Soon), because the Certified card includes Expiring Soon (G15); Certified card selected; first page 40 rows, "Showing 40 of 45"; other cards unchanged. | `<N/A>` | High | EP |
| TD-14 | 3.4 | Click In progress | Positive | L&D | `<EMPTY>` | In progress | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 25 rows, all In progress; "Showing 25 of 25"; other cards unchanged. | `<N/A>` | High | EP |
| TD-15 | 3.4 | Click Expiring Soon | Positive | L&D | `<EMPTY>` | Expiring Soon | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 15 rows, all Expiring Soon; "Showing 15 of 15"; other cards unchanged. | `<N/A>` | High | EP |
| TD-16 | 3.4 | Click Overdue | Positive | L&D | `<EMPTY>` | Overdue | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 15 rows, all Overdue; "Showing 15 of 15"; other cards unchanged. | `<N/A>` | High | EP |
| TD-17 | 3.4 | Click Expired | Positive | L&D | `<EMPTY>` | Expired | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 10 rows, all Expired; "Showing 10 of 10"; other cards unchanged. | `<N/A>` | High | EP |
| TD-18 | 3.5 | Click Overdue twice | Edge | L&D | `<EMPTY>` | Overdue (clicked twice) | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Overdue stays selected; still 15 rows; "Showing 15 of 15" (QA answer). | `<N/A>` | Medium | Rule |
| TD-19 | 3.6 | Click Overdue, then All | Positive | L&D | `<EMPTY>` | Overdue, then All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | All selected; 95 holders; first page 40 rows; "Showing 40 of 95" (QA answer). | `<N/A>` | Medium | Rule |
| TD-20 | 3.7 | Overdue selected: other cards | Positive | L&D | `<EMPTY>` | Overdue | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Cards stay All 95, Certified 45, In progress 25, Expiring Soon 15, Overdue 15, Expired 10; only the rows change (QA answer). | `<N/A>` | Medium | Rule |
| TD-21 | 3.8, 5.1 | Exact name | Positive | L&D | `Holder 042` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 1 row (Holder 042, In progress); cards: All 1, In progress 1, others 0; "Showing 1 of 1". | `<N/A>` | High | EP |
| TD-22 | 5.2, 3.8 | Part of a name | Positive | L&D | `Holder 04` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 10 rows (Holder 040 – Holder 049), all In progress; cards: All 10, In progress 10, others 0; "Showing 10 of 10". | `<N/A>` | High | EP |
| TD-23 | 5.3, 3.8 | Designation | Positive | L&D | `Desig-B` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 32 rows (Desig-B); cards: All 32, Certified 15 (10 + 5 Expiring Soon), In progress 8, Expiring Soon 5, Overdue 5, Expired 4; "Showing 32 of 32". | `<N/A>` | Medium | EP |
| TD-24 | 5.4 | Different case | Edge | L&D | `holder 042`; `HOLDER 042` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Same 1 row as TD-21 for `holder 042` and for `HOLDER 042`. | `<N/A>` | Medium | EP |
| TD-25 | 5.5 | Search while typing | Positive | L&D | `Holder 042` (typed, no Enter) | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | The table shows the 1 matching row after the last character, without pressing Enter (QA answer). | `<N/A>` | Medium | Rule |
| TD-26 | 5.6 | Clear the search | Positive | L&D | `Holder 04`, then <EMPTY> | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | After clearing `Holder 04`: all 95 holders return; "Showing 40 of 95" (QA answer). | `<N/A>` | Medium | Rule |
| TD-27 | 5.7 | Whitespace-only: spaces | Edge | L&D | `␣␣␣` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | TBD – clarify (G12): all rows, no rows or an error. | TBD – clarify (G12) | Medium | EP |
| TD-28 | 5.7 | Whitespace-only: non-breaking spaces | Edge | L&D | `{NBSP}{NBSP}{NBSP}` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-29 | 5.7 | Whitespace-only: tab | Edge | L&D | `{TAB}` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-30 | 5.7 | Spaces around a name | Edge | L&D | `␣Holder 042␣` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | 1 row (Holder 042) if the text is trimmed, 0 rows if not: TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-31 | 5.8 | Special character % | Edge | L&D | `%` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No 5xx and no uncaught page error. Matching: 0 rows if literal, 95 if wildcard: TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-32 | 5.8 | Special character _ | Edge | L&D | `_` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No 5xx and no uncaught page error. Matching: 0 rows if literal, 95 if wildcard: TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-33 | 5.8 | Special character ' | Security | L&D | `'` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No 5xx and no uncaught page error; 0 rows ("no data to show"). | `<N/A>` | Medium | EP |
| TD-34 | 5.8 | Special character \ | Edge | L&D | `\` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No 5xx and no uncaught page error. Matching: TBD – clarify (G12). | TBD – clarify (G12) | Medium | EP |
| TD-35 | 5.9 | Script in the search box | Security | L&D | `<script>alert(1)</script>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No script runs and no alert appears; the table shows "no data to show" and "Showing 0 of 0". A firewall block (HTML 403, VGU-13148 N7) is recorded as a block, not as a pass of the list check. | 200, or a firewall block (N7) | High | EP |
| TD-36 | 5.10, 3.8 | Search with no match | Negative | L&D | `ZZZ-NoMatch` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Table shows "no data to show"; "Showing 0 of 0"; every card shows 0 (QA answer: counts follow the search). | `<N/A>` | Medium | EP |
| TD-37 | — | Email is not a search field | Negative | L&D | `example.test` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | **Blocked by G21:** AC 4 names Name or Designation; the search box reads "Search by Name, Email, Designation". No expected result until answered. | `<N/A>` | Medium | EP |
| TD-38 | 5.11 | Fast typing on a slow network | Edge | L&D | `Holder 042` (typed fast) | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1; slow network | After the last character only Holder 042 is shown (1 row; "Showing 1 of 1"); no older response replaces it. | `<N/A>` | High | Rule |
| TD-39 | 5.12 | Very long search text | Boundary | L&D | `A{1000}` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | No 5xx and no uncaught page error; the longest allowed text and whether it is cut: TBD – clarify (G12). | TBD – clarify (G12) | Medium | BVA |
| TD-40 | 6.1, 6.2 | Filter option lists | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Designation: Desig-A, Desig-B, Desig-C; Area: Area-1, Area-2; Requirement: Mandatory, Recommended (**blocked by G17** for the Requirement list: the page offers Mandatory, Recommended and Self). Fixed order, from the database by id (QA answer). | `<N/A>` | Medium | Rule |
| TD-41 | 6.12, 3.9 | One Designation | Positive | L&D | `<EMPTY>` | All | Desig-A | `<NONE>` | `<NONE>` | 40 | H — C1 | 32 rows, all Desig-A; cards: All 32, Certified 15 (10 + 5 Expiring Soon), In progress 9, Expiring Soon 5, Overdue 5, Expired 3; first page 32 rows; "Showing 32 of 32". | `<N/A>` | High | EP |
| TD-42 | 6.3 | Two Designations | Edge | L&D | `<EMPTY>` | All | Desig-A, Desig-B | `<NONE>` | `<NONE>` | 40 | H — C1 | OR: 64 rows (32 + 32). AND: 0 rows (a holder has one designation). Which: TBD – clarify (G11). | TBD – clarify (G11) | High | EP |
| TD-43 | 6.4 | Area-1 | Positive | L&D | `<EMPTY>` | All | `<NONE>` | Area-1 | `<NONE>` | 40 | H — C1 | 50 rows (Holder 001 – 050); first page 40 rows; "Showing 40 of 50"; cards: All 50, Certified 30, In progress 20, others 0. Area is not shown in the table: check against the holders API. | `<N/A>` | Medium | EP |
| TD-44 | 6.4 | Area-2 | Positive | L&D | `<EMPTY>` | All | `<NONE>` | Area-2 | `<NONE>` | 40 | H — C1 | 45 rows (Holder 051 – 095); "Showing 40 of 45"; cards: All 45, In progress 5, Expiring Soon 15, Overdue 15, Expired 10, Certified 0. | `<N/A>` | Medium | EP |
| TD-45 | 6.5 | Requirement Mandatory | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | Mandatory | 40 | H — C1 | 48 rows (odd holder numbers); "Showing 40 of 48"; cards: All 48, Certified 22 (15 + 7 Expiring Soon), In progress 13, Expiring Soon 7, Overdue 8, Expired 5. | `<N/A>` | Medium | EP |
| TD-46 | 6.5 | Requirement Recommended | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | Recommended | 40 | H — C1 | 47 rows (even holder numbers); "Showing 40 of 47"; cards: All 47, Certified 23 (15 + 8 Expiring Soon), In progress 12, Expiring Soon 8, Overdue 7, Expired 5. | `<N/A>` | Medium | EP |
| TD-47 | 6.5 | Requirement: both values | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | Mandatory, Recommended | 40 | H — C1 | OR: 95 rows. AND: 0 rows. Which: TBD – clarify (G11). | TBD – clarify (G11) | Medium | EP |
| TD-48 | 6.6 | One Designation and one Requirement | Positive | L&D | `<EMPTY>` | All | Desig-A | `<NONE>` | Mandatory | 40 | H — C1 | 16 rows (Holder 001, 007, 013 … 091), all Desig-A and Mandatory; "Showing 16 of 16"; cards: All 16, Certified 7 (5 + 2 Expiring Soon), In progress 5, Expiring Soon 2, Overdue 3, Expired 1 (filters combine with AND: QA answer). | `<N/A>` | High | EP |
| TD-49 | 6.7 | Option picked, Apply Filter not clicked | Negative | L&D | `<EMPTY>` | All | Desig-A (picked, not applied) | `<NONE>` | `<NONE>` | 40 | H — C1 | Nothing changes: 95 holders, "Showing 40 of 95", cards as in TD-12. | `<N/A>` | Medium | Rule |
| TD-50 | 6.8 | Apply Filter keeps card and search | Positive | L&D | `Holder 07` | Overdue | Desig-A | `<NONE>` | `<NONE>` | 40 | H — C1 | Overdue stays selected and the search text stays; 3 rows (Holder 073, 076, 079); "Showing 3 of 3" (QA answer). | `<N/A>` | Medium | Rule |
| TD-51 | 6.9 | Reset | Positive | L&D | `Holder 07`, then Reset | Overdue | Desig-A, then Reset | `<NONE>` | `<NONE>` | 40 | H — C1 | Filters and search text cleared; Overdue stays selected; 15 rows; "Showing 15 of 15" (QA answer). | `<N/A>` | High | Rule |
| TD-52 | 6.10 | Card, search and two filters together | Positive | L&D | `Holder 07` | Overdue | Desig-A | `<NONE>` | Mandatory | 40 | H — C1 | 2 rows (Holder 073, 079; 076 is Recommended); cards: All 2, Overdue 2, others 0; "Showing 2 of 2". | `<N/A>` | High | EP |
| TD-53 | 6.11 | Filters that match nothing | Negative | L&D | `<EMPTY>` | Expiring Soon | `<NONE>` | Area-1 | `<NONE>` | 40 | H — C1 | 0 rows ("Expiring Soon" holders are all in Area-2); "no data to show"; "Showing 0 of 0" (QA answer). | `<N/A>` | Medium | EP |
| TD-54 | 7.1 | Default page size | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | First page 40 rows; "Showing 40 of 95" (QA answer). | `<N/A>` | High | EP |
| TD-55 | 7.2 | Page size 10 | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 10 | H — C1 | 10 rows; "Showing 10 of 95". | `<N/A>` | Medium | EP |
| TD-56 | 7.2 | Page size 15 | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 15 | H — C1 | 15 rows; "Showing 15 of 95". | `<N/A>` | Medium | EP |
| TD-57 | 7.2 | Page size 20 | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 20 | H — C1 | 20 rows; "Showing 20 of 95". | `<N/A>` | Medium | EP |
| TD-58 | 7.3 | First, Previous, Next, Last | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Next: page 2 (SN. 41 – 80). Last: page 3 (SN. 81 – 95, 15 rows). Previous: page 2. First: page 1 (QA answer: the four controls). | `<N/A>` | High | Rule |
| TD-59 | 7.4 | "Showing X of X" on each page | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Page 1: "Showing 40 of 95". Page 2: "Showing 40 of 95". Page 3: "Showing 15 of 95" (QA answer). | `<N/A>` | High | BVA |
| TD-60 | 7.5 | Count with a filter | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | Mandatory | 40 | H — C1 | Mandatory, page 1: "Showing 40 of 48"; page 2: "Showing 8 of 48" (QA answer). | `<N/A>` | Medium | BVA |
| TD-61 | 7.6 | Every page together | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 20 | H — C1 | At size 20, five pages together show 95 different holders: none missing, none repeated. | `<N/A>` | High | Rule |
| TD-62 | 7.7 | SN. across pages | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Page 2 starts at SN. 41; page 3 starts at SN. 81 (QA answer: SN. continues). | `<N/A>` | Medium | BVA |
| TD-63 | 7.8 | Page number after a change | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | From page 3, after each change (search `Holder 04`, a filter, a card click, Reset, a page-size change) the table shows rows of the changed list, never "no data to show" while that list has rows. The page number after each change: TBD – clarify (G5). | TBD – clarify (G5) | High | Rule |
| TD-64 | 7.3, 7.4 | 1,000 holders | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C12 (1,000 holders) | All card 1000; 25 pages at size 40; the first and the last page read "Showing 40 of 1000". | `<N/A>` | Medium | BVA |
| TD-65 | 4.1, 4.2 | Columns and Name cell | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Columns SN., Name, Requirement, Status, Deadline date, Certified Date, Expiry Date (G18, QA 2026-12-04: no Email Address column, not a defect). Name cell: avatar, "Holder 001" and "Desig-A". | `<N/A>` | High | Rule |
| TD-66 | 4.3 | Requirement per holder | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 001: Mandatory. Holder 002: Recommended. Both equal the holders API (QA answer: per holder). | `<N/A>` | Medium | EP |
| TD-67 | 4.4 | Date format | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 001: Certified Date and Expiry Date show as "Mmm D, YYYY" (for example Dec 3, 2026); the Expiry Date is D0 + 365 (QA answer). | `<N/A>` | Medium | Rule |
| TD-68 | 4.5 | Empty Certified Date | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 031 (In progress): Certified Date shows "-" (QA answer). | `<N/A>` | Medium | EP |
| TD-69 | 4.10 | Empty Expiry Date | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 031: Expiry Date shows "-" (QA answer). | `<N/A>` | Medium | EP |
| TD-70 | 4.11 | Empty Deadline date | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 091 (Expired, no Deadline): Deadline date shows "-" (QA answer). | `<N/A>` | Medium | EP |
| TD-71 | 4.9 | Email Address values (**removed, G18**: no such column; not run) | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Holder 001 shows `holder001@example.test`; every row equals the holders API. | `<N/A>` | Medium | EP |
| TD-72 | 4.6, 4.7 | First page order | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Rows Holder 001 to Holder 040, in that order: inserted order, by id (QA answer; G9 open). | `<N/A>` | Medium | Rule |
| TD-73 | 4.8 | HTML in a name | Security | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C3 | The holder whose name is `<b>x</b> Holder` shows exactly those characters as text; nothing is bold; no script runs. | `<N/A>` | High | EP |
| TD-74 | 8.1, 8.2 | Loading state | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1; slow network | Only a loading icon, no text, then the data; "no data to show" never appears before the data arrives (QA answer). | `<N/A>` | Medium | Rule |
| TD-75 | 8.3 | Certification with no holders | Edge | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C2 (0 holders) | "no data to show"; "Showing 0 of 0" (QA answer). Card numbers not asserted (not stated). | `<N/A>` | Medium | EP |
| TD-76 | 8.4 | Holders request fails | Negative | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1; failing holders request | No uncaught page error and no holder rows; the message or screen: TBD – clarify (G8). | TBD – clarify (G8) | High | Rule |
| TD-77 | 8.8 | Search request fails | Negative | L&D | `Holder 042` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1; failing search request | The typed text `Holder 042` stays in the box and the page does not crash; the error message: TBD – clarify (G8). | TBD – clarify (G8) | Medium | Rule |
| TD-78 | 8.6 | Certification that does not exist (page) | Negative | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | An id used by no certification | **Blocked by G19:** QA answer is the "Oops" page as in TD-04; on QA, L&D saw the detail layout with six cards at 0. | `<N/A>` | Medium | EP |
| TD-79 | 8.7 | Certification that does not exist (API) | Negative | L&D | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | `<N/A>` | An id used by no certification | No holder data in the response body. | 404 (seen on QA, API runs 1 and 5; QA answer; G7 open on the AC) | High | EP |
| TD-80 | 9.1 | Counts match the Certifications page | Positive | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C1 | Certifications page row for Cert H: Holders 95, Expiring Soon 15, Overdue 15. Detail cards: All 95 (blocked by G14), Expiring Soon 15 and Overdue 15 (blocked by G1). | TBD – clarify (G14) | High | Rule |
| TD-81 | 3.10 | Expiry D0 + T + 1 | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C5 | Card counts All 1, Certified 1 (working assumption for G1). | `<N/A>` | Medium | BVA |
| TD-82 | 3.10 | Expiry D0 + T | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C6 | Expiring Soon 1 if the threshold day counts (Certified card 1 either way, G15), Certified-only if not: TBD – clarify (G1). | TBD – clarify (G1) | High | BVA |
| TD-83 | 3.10 | Expiry D0 + T − 1 | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C7 | Expiring Soon 1 (working assumption for G1). | `<N/A>` | Medium | BVA |
| TD-84 | 3.10 | Expiry D0 (today) | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C8 | Exactly one of Expiring Soon or Expired is 1: TBD – clarify (G1, D1). | TBD – clarify (G1, D1) | High | BVA |
| TD-85 | 3.10 | Expiry D0 − 1 | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C9 | Expired 1 (working assumption for G1). | `<N/A>` | Medium | BVA |
| TD-86 | 3.10 | Deadline D0, not certified | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C10 | Overdue 1 if the deadline day counts as late, In progress 1 if not: TBD – clarify (G1, D1). | TBD – clarify (G1, D1) | High | BVA |
| TD-87 | 3.10 | Deadline D0 − 1, not certified | Boundary | L&D | `<EMPTY>` | All | `<NONE>` | `<NONE>` | `<NONE>` | 40 | H — C11 | Overdue 1 (working assumption for G1). | `<N/A>` | Medium | BVA |

---

## B. Coverage Summary

### Rows per category

| Category | Rows | TD-IDs |
|----------|------|--------|
| Positive | 39 | TD-09, TD-10, TD-12, TD-13, TD-14, TD-15, TD-16, TD-17, TD-19, TD-20, TD-21, TD-22, TD-23, TD-25, TD-26, TD-40, TD-41, TD-43, TD-44, TD-45, TD-46, TD-48, TD-50, TD-51, TD-52, TD-54, TD-55, TD-56, TD-57, TD-58, TD-60, TD-61, TD-65, TD-66, TD-67, TD-71, TD-72, TD-74, TD-80 |
| Boundary | 11 | TD-39, TD-59, TD-62, TD-64, TD-81, TD-82, TD-83, TD-84, TD-85, TD-86, TD-87 |
| Negative | 9 | TD-11, TD-36, TD-37, TD-49, TD-53, TD-76, TD-77, TD-78, TD-79 |
| Edge | 17 | TD-18, TD-24, TD-27, TD-28, TD-29, TD-30, TD-31, TD-32, TD-34, TD-38, TD-42, TD-47, TD-63, TD-68, TD-69, TD-70, TD-75 |
| Security | 3 | TD-33, TD-35, TD-73 |
| Role | 8 | TD-01, TD-02, TD-03, TD-04, TD-05, TD-06, TD-07, TD-08 |
| **Total** | **87** | |

**By technique:** BVA 12 · EP 45 · Rule 30
**By priority:** High 37 · Medium 50 · Low 0
**Rows whose expected result is fully "TBD – clarify":** 3 (TD-27, TD-28, TD-29). Partly TBD: TD-10, TD-11, TD-30, TD-31, TD-32, TD-34, TD-39, TD-42, TD-47, TD-63, TD-76, TD-77, TD-82, TD-84, TD-86.

### Test-case traceability

| Test case | Rows |
|-----------|------|
| 1.1 L&D opens the detail page | TD-01 |
| 1.2 Super Admin opens the detail page | TD-02 |
| 1.3 Employee does not see the tab | TD-03 |
| 1.4 Employee blocked by direct URL | TD-04 |
| 1.5 API with no session | TD-05 |
| 1.6 API with an invalid token | TD-06 |
| 1.7 API with an expired token | TD-07 |
| 1.8 API as a signed-in Employee | TD-08 |
| 1.9 API as L&D | TD-01 |
| 1.10 API as Super Admin | TD-02 |
| 2.1 Row click opens the right certification | TD-01 |
| 2.2 A second certification opens its own page | TD-09 |
| 2.4 Filters are reset after Back | TD-10 |
| 2.5 Direct URL as L&D | TD-01 |
| 3.1 Six cards shown | TD-12 |
| 3.2 Counts equal the real number of holders | TD-12 |
| 3.3 The five status cards add up to All | TD-12 |
| 3.4 A status card filters the table | TD-13, TD-14, TD-15, TD-16, TD-17 |
| 3.5 A second click does not clear the card | TD-18 |
| 3.6 The All card returns the full list | TD-19 |
| 3.7 Other cards do not change on a card click | TD-20 |
| 3.8 Counts follow the search text | TD-21, TD-22, TD-23, TD-36 |
| 3.9 Counts follow the filters | TD-41 |
| 3.10 A holder's Status agrees with their dates | TD-81, TD-82, TD-83, TD-84, TD-85, TD-86, TD-87 |
| 4.1 Eight columns shown | TD-65 |
| 4.2 Name cell content | TD-65 |
| 4.3 Requirement is per holder | TD-66 |
| 4.4 Date format | TD-67 |
| 4.5 Empty date | TD-68 |
| 4.6 Rows match the real holders on the first page | TD-72 |
| 4.7 Row order | TD-72 |
| 4.8 HTML in a name is shown as text | TD-73 |
| 4.9 Email Address values | TD-71 |
| 4.10 Empty Expiry Date | TD-69 |
| 4.11 Empty Deadline date | TD-70 |
| 5.1 Search by exact name | TD-21 |
| 5.2 Search by part of a name | TD-22 |
| 5.3 Search by designation | TD-23 |
| 5.4 Search ignores case | TD-24 |
| 5.5 Search runs while typing | TD-25 |
| 5.6 Clearing search restores the list | TD-26 |
| 5.7 Whitespace-only search | TD-27, TD-28, TD-29, TD-30 |
| 5.8 Special characters in search | TD-31, TD-32, TD-33, TD-34 |
| 5.9 Script in the search box | TD-35 |
| 5.10 Search with no match | TD-36 |
| 5.11 Fast typing shows the final result | TD-38 |
| 5.12 Very long search text | TD-39 |
| 6.1 Filter controls shown | TD-40 |
| 6.2 Option lists | TD-40 |
| 6.3 Several values in one filter | TD-42 |
| 6.4 Area filter | TD-43, TD-44 |
| 6.5 Requirement filter | TD-45, TD-46, TD-47 |
| 6.6 Filters across fields | TD-48 |
| 6.7 Options picked but not applied | TD-49 |
| 6.8 Apply Filter keeps card and search | TD-50 |
| 6.9 Reset | TD-51 |
| 6.10 Card, search and filters together | TD-52 |
| 6.11 Filter with no match | TD-53 |
| 6.12 One Designation | TD-41 |
| 7.1 Default page size | TD-54 |
| 7.2 Page-size options | TD-55, TD-56, TD-57 |
| 7.3 Pagination controls | TD-58, TD-64 |
| 7.4 "Showing X of X" on each page | TD-59, TD-64 |
| 7.5 The count follows search and filters | TD-60 |
| 7.6 No rows lost or repeated | TD-61 |
| 7.7 SN. continues across pages | TD-62 |
| 7.8 Page after a change | TD-63 |
| 8.1 Loading state | TD-74 |
| 8.2 Loading ends cleanly | TD-74 |
| 8.3 Certification with no holders | TD-75 |
| 8.4 Loading the holders fails | TD-76 |
| 8.5 Session expires on the page | TD-11 |
| 8.6 Certification that doesn't exist | TD-78 |
| 8.7 API for a certification that doesn't exist | TD-79 |
| 8.8 Search or Apply Filter request fails | TD-77 |
| 9.1 Counts match the Certifications page | TD-80 |
| — (matrix-only) | TD-37 |

Test cases with no data dimension (no matrix row): 2.3 Back returns to the Certifications page.

**Not applicable:** no form fields, no file upload, no create, edit or delete (`CLAUDE.md` rules 2, 4 and 5); no date input (dates are seed data only).

**Out of scope for this ticket:** the Certifications list page (VGU-13149); creating certifications (VGU-13151) and issuers (VGU-13152).

---

## C. Open Questions

One list per ticket. **G** = a requirement gap, defined in the test-case file. **D** = a data-level question that only came up while choosing exact values.

Rows blocked by an open question use the **working assumption** until it is answered. Do not mark those rows passed or failed against the assumption alone.

### Requirement gaps (from the test cases)

| ID | Question (short form) | Working assumption until answered | Rows affected | Status |
|----|-----------------------|-----------------------------------|---------------|--------|
| G1 | What defines each status and the Expiring Soon threshold? | T = 30 days; Certified = certified, expiry after D0 + T; Expiring Soon = certified, expiry within D0 … D0 + T; Expired = certified, expiry before D0; Overdue = not certified, Deadline before D0; In progress = not certified, Deadline D0 or later. Boundary rows are TBD | TD-12, TD-13, TD-14, TD-15, TD-16, TD-17, TD-81, TD-82, TD-83, TD-84, TD-85, TD-86, TD-87, TD-80 | Open |
| G2 | First X in "Showing X of X" | Answered (QA): the first X is the rows on the current page | TD-59, TD-60 | Answered (QA) |
| G3 | Order of filter options | Answered (QA): fixed, by database id | TD-40 | Answered (QA) |
| G4 | Default row order; SN. across pages | Answered (QA): inserted order (by id); SN. continues | TD-72, TD-62 | Answered (QA) |
| G5 | Page after a search, filter, card click, Reset or page-size change | Rows of the changed list are shown; the page number is TBD | TD-63 | Open |
| G6 | Status for a signed-in user without the role | 403 | TD-08 | Open |
| G7 | Status for a certification that does not exist | 404 | TD-79 | Open |
| G8 | Load failure and session expiry behaviour | None. Expected message or screen is TBD | TD-11, TD-76, TD-77 | Open |
| G9 | Are the QA answers confirmed by the team? | QA answers are used and labelled "QA answer" | TD-72 | Open |
| G10 | Area is a filter but not a column | Answered (QA): intended; Area is checked through the holders API | TD-43, TD-44 | Answered (QA) |
| G11 | Several values in one filter: OR or AND? | None. Expected result is TBD (OR and AND both listed) | TD-42, TD-47 | Open |
| G12 | Whitespace-only search, special characters, longest search text | None. Expected result is TBD; only "no 5xx, no uncaught page error" is asserted | TD-27, TD-28, TD-29, TD-30, TD-31, TD-32, TD-34, TD-39 | Open |
| G13 | Card selected after Back and reopening | None. The card is not asserted; expected result is TBD | TD-10 | Open |
| G14 | Does Holders on the Certifications page equal the All card? | Assumed equal; row marked blocked | TD-80 | Open |
| G15 | Do Certified and Expiring Soon overlap? | Answered (QA, 2026-12-03): yes, Certified includes Expiring Soon | TD-12, TD-13 | Answered (QA) |
| G16 | Employee direct URL: "Oops" page (QA answer) or "Access Denied" (seen on QA)? | None. Expected result is TBD | TD-04 | Open |
| G17 | Requirement filter offers Mandatory, Recommended and Self; what does Self mean? | None for the Self value; Requirement rows are TBD | TD-40 | Open |
| G18 | No Email Address column on the real page (7 columns, AC lists 8) | Answered (QA, 2026-12-04): not a defect; the page is right | TD-65, TD-71 | Answered (QA) |
| G19 | Unknown id as L&D: "Oops" page (QA answer) or the detail layout with zeros (seen on QA)? | None. Expected result is TBD | TD-78 | Open |
| G20 | Do inactive designations show in the Designation filter? | Answered (QA, 2026-12-04): no | DB-02 | Answered (QA) |
| G21 | Is Email a search field? AC 4 names Name or Designation; the search box reads "Search by Name, Email, Designation" | None. No expected result | TD-37 | Open |

### Data-level questions (new in this matrix)

| ID | Question | Working assumption until answered | Rows affected | Status |
|----|----------|-----------------------------------|---------------|--------|
| D1 | Which timezone decides "today" for Expiring Soon, Expired and Overdue (Nepal is UTC+05:45)? | The Nepal date. Boundary rows use D0 as the Nepal date and are run when it differs from the UTC date | TD-81, TD-82, TD-83, TD-84, TD-85, TD-86, TD-87 | Open |
| D2 | Which Deadline values do seed holders have? | Only the empty "-" and the date format are asserted; the other Deadline values in H are placeholders, not requirements | TD-70, TD-67 | Open |
| D3 | Can seed dataset H (95 holders, C1 – C12) be created on QA, where there is no cleanup and the database is read-only, or must existing certifications with similar data be found? | If H cannot be created, rows that need it are recorded as not run, never as passed | All rows with Data State H | Open |
