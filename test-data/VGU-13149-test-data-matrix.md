# VGU-13149 — Certifications Page: Test Data Matrix

**Ticket:** VGU-13149 — As an L&D user, I want to view, search, and filter all certifications on the Certifications page so that I can track company-wide credential metrics.
**Source of rules:** `test-cases/VGU-13149-certifications-page.md` + `CLAUDE.md` role definitions.
**Traceability:** The **TC Ref** column links each row to scenario IDs in the test-case file. `—` = a matrix-only row with no matching test case.
**Open questions:** Requirement gaps (G1 – G24) live in the test-case file, §10. This file adds only data-level questions (D1 – D3). Both are listed with their working assumptions in §C.

> **How this was produced:** generated with `templates/test-data-matrix-template.md` in the same Claude Code session that reviewed VGU-13152, so it had every lesson from that review in context. It was then reviewed (9 findings + 7 uncovered input types) and corrected. It shows what the template produces with that help, not what the rules achieve on their own. For that comparison, regenerate it in a fresh session.

---

## Input fields / parameters

This is a view page: there is no form and no upload, so `CLAUDE.md` rules 4 and 5 don't apply. Most "input" is the data already in the system, which decides what the table shows.

| # | Field | Type | Rules from AC | Not in AC (see §C) |
|---|-------|------|---------------|--------------------|
| F1 | **Role** (who views) | Session / token | L&D and Super Admin can view. Employee cannot. | What an unauthorized user sees, and API status (G13); other roles (G15); session expiry (G16) |
| F2 | **Search** (certificate name or tag) | Text query | Matches certificate name (substring) or tag; case-insensitive; updates "Showing X of Y" | Trimming, whitespace-only, accents, partial tags (G4); when it runs and whether it re-fetches (G5); max length (G6) |
| F3 | **Search issuer** (inside Filter by Issuer) | Text query | Filters the issuer list | Same matching questions as F2 (G4); no-match message (G8) |
| F4 | **Issuer filter** | Multi-select | One or more issuers | OR / AND logic (G11); zero-certification issuers listed? (G17) |
| F5 | **Holder expiry date** (seed data) | Date | Drives Holders, Expiring Soon and Overdue counts | Threshold (G1); "today" (G2); who counts as a holder (G3); stored or calculated (G20); which timezone decides "today" (D1) |
| F6 | **Tags per certification** (seed data) | List with display cut-off | Overflow shows a +N badge | Inline cut-off K (G7); zero tags — display (G18) and whether they can exist at all (G21); longest tag (D3) |
| F7 | **Certificate name, validity** (seed data) | Text / display-only | Shown in the table. Validity is set per certification as a number of months; blank = no expiration (VGU-13151) | Long names (G10); longest name allowed (D3); validity format and empty value (G9) |
| F8 | **Holders, Expiring Soon, Overdue** | Derived counts | Counts of users in each status | Same as F5; display of large numbers |
| F9 | **Data volume / network** (environment) | Environment | Skeleton while loading; empty state when there is no data | Empty-state design (G8); load failure (G19); pagination — the API returns 40 per page (G22); page size and load target (D2); inactive certifications (G23) |

### Partitions and boundaries per field

`T` = the Expiring Soon threshold in days (G1). Working assumption: **T = 30**. `D0` = the date the test runs. `K` = how many tags show inline before the +N badge (G7).

| Field | Valid partitions | Invalid partitions | Boundary values |
|-------|------------------|--------------------|-----------------|
| Search | Exact name; partial name; full tag; partial tag (G4); mixed case; Unicode; accents (G4) | No match; issuer name (not searchable); wildcard characters `%` `_`; regex characters; quote; script; SQL injection; whitespace-only (G4) | Short term vs very long term `A{1000}` (G6); rapid typing |
| Search issuer | Partial; mixed case; accented issuer | No match; script | — |
| Issuer filter | None selected; one; several; all; issuer with special characters or accents | Issuer with zero certifications (G17) | 0 / 1 / several / all 9 issuers; deselect; combined with search |
| Holder expiry date | No expiry; far future; within threshold; expired | — | D0 − 1 / D0 / D0 + T − 1 / D0 + T / D0 + T + 1, each on its own certification with one holder |
| Tags per certification | Fits inline; overflows | — | 0 (only via migrated data, G21) / K / K + 1 / 8 tags; one tag of maximum length (D3) |
| Holders per certification | 0; 1; 3 | Same user linked twice; deactivated user (G3) | 0 / 1 / 3 / 1,000 |
| Validity | Filled, in months (e.g. 36) | None = no expiration (G9) | — |
| Data volume / network | 16 certifications (seed S) | Load fails (G19) | 0 certifications / 16 / 1,000; slow network |

### Notation

| Token | Meaning |
|-------|---------|
| `A{n}`, `B{n}`, `T{n}` | That letter repeated *n* times. In Playwright: `'A'.repeat(n)`. Different letters keep long values from matching each other in search |
| `␣` | One ordinary space (U+0020), shown as `␣` so it's visible. Type a real space |
| `{NBSP}` | Non-breaking space, U+00A0 |
| `<EMPTY>` | An empty string: the search box is cleared on purpose |
| `<NONE>` | No issuer selected in the filter |
| `<N/A>` | The column does not apply to this row |
| `<NO TOKEN>` | Request sent with no auth token |
| `D0`, `T`, `K` | Test date (Nepal date); Expiring Soon threshold in days (working assumption 30, G1); inline tag cut-off (G7) |
| `Lmax`, `Lt` | Longest certificate name and longest tag the system allows (D3) |
| `C1` – `C16`, `U1` – `U12` | Certifications and users in seed dataset S (Preconditions) |

Expand the tokens to real values before typing or sending the data.

### Preconditions

Everything below must exist before the rows that use it are run. How to create it is environment setup and isn't covered here.

| ID | Item | Type | Specification | Used by |
|----|------|------|---------------|---------|
| P1 | Seed dataset **S** | Seed records | Exactly the 9 issuers, 16 certifications and holder links in the table below, and nothing else. Every "Showing X of 16" depends on it | All rows except TD-25, TD-65, TD-79 |
| P2 | One user per role | Environment | Active users with the L&D, Super Admin and Employee roles | All rows |
| P3 | Empty environment | Seed state | Zero certifications. Use a separate environment or snapshot — don't delete shared test data | TD-25 |
| P4 | Volume dataset | Seed state | 1,000 certifications. Exactly two have a name containing `CK` (case-insensitive), and no tag contains it. One certification has 1,000 holders, all expiring D0 + 365 | TD-65, TD-79 |
| P5 | Slow network | Environment | A throttled network profile (e.g. "Slow 3G") | TD-23, TD-24, TD-75 |
| P6 | Add New Issuer (VGU-13152) | Feature | Available to the L&D user during the run | TD-61, TD-62 |
| P7 | User–certification linking | Access | A way to link and unlink a user and a certification (as test cases 9.3 / 9.4 do) | TD-63, TD-64 |
| P8 | Failing certifications request | Environment | A way to make the certifications request fail (e.g. Playwright request interception returning a server error) | TD-81 |

**Run order — rows that change S:**
- TD-63 links a user and TD-64 unlinks it. Always run them as a pair; TD-64 restores S.
- TD-61 creates an issuer, which the AC gives no way to delete. **Run TD-61 and TD-62 last**, then reset S before the next run. Run earlier, they would break TD-57 ("all 9 issuers").

**Seed dataset S** — 9 issuers, 16 certifications. `Udemy` is an issuer with no certifications.

| Cert | Certificate name | Issuer | Tags | Validity | Holders (user: expiry date) |
|------|------------------|--------|------|----------|-----------------------------|
| C1 | `AWS Solutions Architect` | AWS | cloud, security | 36 months | U1: D0 + 365 · U2: D0 + T − 1 · U3: D0 − 1 |
| C2 | `PMP` | PMI | management | **none** | U4: no expiry |
| C3 | `CISSP` | ISC2 | security, cissp, audit, risk, governance, network, crypto, iam (8) | 36 months | U5: **D0 + T** |
| C4 | `CKA` | Linux Foundation | cloud, kubernetes | 36 months | U6: **D0 + T + 1** |
| C5 | `CKAD` | Linux Foundation | **none** (migrated data only, G21) | 24 months | U7: **D0** (the Nepal date) |
| C6 | `Azure Fundamentals` | Microsoft | cloud | 12 months | **none** |
| C7 | `B{Lmax}` | Microsoft | long | 12 months | U1: D0 + 365 |
| C8 | `Café Académie Pro` | Microsoft | français | 24 months | U2: D0 + 365 |
| C9 | `100% Agile_Coach` | PMI | agile | 24 months | U3: D0 + 365 |
| C10 | `O'Reilly Data Cert` | Linux Foundation | data | 12 months | U4: D0 + 365 |
| C11 | `ITIL 4` | Axelos | itil | 36 months | U9 linked **twice**: D0 + 365 |
| C12 | `PRINCE2` | Axelos | project | 36 months | U8 (**deactivated** user): D0 + 365 |
| C13 | `GDPR Practitioner` | `Test & Co. (Cert) #1` | privacy | 24 months | U11: **D0 + T − 1** |
| C14 | `Six Sigma Green Belt` | `Académie Française` | `T{Lt}` | 24 months | U12: **D0 − 1** |
| C15 | `ISTQB Foundation` | ISC2 | qa1 … qa**K** (K tags) | 36 months | **none** |
| C16 | `ISTQB Advanced` | ISC2 | qa1 … qa**K+1** (K + 1 tags) | 36 months | **none** |

- Every expiry boundary (D0 − 1, D0, D0 + T − 1, D0 + T, D0 + T + 1) has its own certification with exactly one holder (C14, C5, C13, C3, C4), so a count can only change because of the date under test. C1 keeps 3 mixed holders for test case 9.5.
- Validity is in months, as Add New Certification (VGU-13151) enters it.
- How to set expiry dates depends on G20: set them directly if stored per holder, otherwise set each holder's issue date so issue date + Validity gives the expiry.
- Give every seed holder the COMPLETED status, so G24 (which statuses count) doesn't change the seed counts.
- **C5 has zero tags,** which Add New Certification can't create because Tag(s) is required (VGU-13151). It can only come from Phase I data migrated by VGU-13135, or a direct database change (G21). If G21 says zero tags can't exist, give C5 a tag that doesn't contain `ck` (so TD-29 still returns 2 rows) and drop TD-20.
- U10 has no certifications; TD-63 / TD-64 use it.

---

## A. Test Data Matrix

| TD-ID | TC Ref | Scenario | Category | Role | Search Term | Issuer Filter | Data State | Expected Result | Expected Message / Status Code | Priority | Technique |
|-------|--------|----------|----------|------|-------------|---------------|------------|-----------------|-------------------------------|----------|-----------|
| TD-01 | 1.1, 7.1 | L&D opens the page | Role | L&D | `<N/A>` | `<NONE>` | S | Page loads with 16 rows. Count reads "Showing 16 of 16". | 200 | High | Rule |
| TD-02 | 1.2, 7.1 | Super Admin opens the page | Role | Super Admin | `<N/A>` | `<NONE>` | S | Page loads with 16 rows. Count reads "Showing 16 of 16". | 200 | High | Rule |
| TD-03 | 1.3 | Employee looks for the page in the navigation | Role | Employee | `<N/A>` | `<N/A>` | S | No certification data is reachable from the navigation (hidden item vs 403 page: TBD – clarify (G13)). | TBD – clarify (G13) | High | Rule |
| TD-04 | 1.4 | Employee opens the page URL directly | Role | Employee | `<N/A>` | `<N/A>` | S | No certificate names, tags or counts are rendered (redirect vs error page: TBD – clarify (G13)). | 403 or redirect – TBD – clarify (G13) | High | Rule |
| TD-05 | — | Employee calls the certifications list API directly | Role | Employee | `<N/A>` | `<N/A>` | S | No certification data in the response body. | 403 Forbidden (G13) | High | Rule |
| TD-06 | — | Certifications list API with no token | Role | `<NO TOKEN>` | `<N/A>` | `<N/A>` | S | No certification data in the response body. | 401 Unauthorized (G13) | High | Rule |
| TD-07 | 8.5 | Session expires, then the user searches | Negative | L&D | `CK` | `<NONE>` | S; session expired | No results are loaded with the expired session. User sees a session error or the login page (TBD – clarify (G16)). | 401; msg TBD – clarify (G16) | Medium | Rule |
| TD-08 | 2.1 | Column headers | Positive | L&D | `<N/A>` | `<NONE>` | S | Headers read, in order: Certificate, Tags, Validity, Holders, Expiring Soon, Overdue. | `<N/A>` | High | Rule |
| TD-09 | 2.4, 9.5, 9.6, 9.7 | Mixed holders on one certification | Positive | L&D | `<N/A>` | `<NONE>` | S — row C1 | C1 shows Expiring Soon 1 (U2) and Overdue 1 (U3). Holders = 2 if expired holders are left out (the rule observed on QA), 3 if they count: TBD – clarify (G3). Working assumption: 2. | `<N/A>` | High | Rule |
| TD-10 | 2.4 | Holder with no expiry | Positive | L&D | `<N/A>` | `<NONE>` | S — row C2 | C2 shows Holders 1, Expiring Soon 0, Overdue 0. | `<N/A>` | Medium | EP |
| TD-11 | 2.4 | Certification with no holders | Edge | L&D | `<N/A>` | `<NONE>` | S — row C6 | C6 shows Holders 0, Expiring Soon 0, Overdue 0. Working assumption: the number 0, not a blank cell. | `<N/A>` | Medium | EP |
| TD-12 | 9.6 | Expiry exactly at the threshold (D0 + T) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C3 | C3 Expiring Soon = 1 if the threshold day is included, 0 if not: TBD – clarify (G1). Holders 1, Overdue 0. | `<N/A>` | High | BVA |
| TD-13 | 9.6 | Expiry one day past the threshold (D0 + T + 1) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C4 | C4 shows Holders 1, Expiring Soon 0, Overdue 0. | `<N/A>` | High | BVA |
| TD-14 | 9.6, 9.7 | Expiry today (D0) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C5 | C5 counts U7 in exactly one of Expiring Soon or Overdue, never both. Which one: TBD – clarify (G2). | `<N/A>` | High | BVA |
| TD-15 | 9.6, 9.7 | "Today" decided by the Nepal date, not UTC | Edge | L&D | `<N/A>` | `<NONE>` | S — row C5 (U7's expiry = today's Nepal date); run between 00:00 and 05:45 NPT | Same C5 counts as TD-14. If they differ, the app uses the UTC date (D1). | `<N/A>` | Medium | Rule |
| TD-16 | 2.4 | Deactivated user as holder | Edge | L&D | `<N/A>` | `<NONE>` | S — row C12 | C12 Holders = 1 if former employees count, 0 if not: TBD – clarify (G3). | `<N/A>` | Medium | Rule |
| TD-17 | 2.4, 9.5 | Same user linked twice | Edge | L&D | `<N/A>` | `<NONE>` | S — row C11 | C11 Holders = 1 if users are counted once, 2 if links are counted: TBD – clarify (G3). Working assumption: 1. | `<N/A>` | Medium | Rule |
| TD-18 | 2.2 | Tags overflow far past the cut-off (8 tags) | Positive | L&D | `<N/A>` | `<NONE>` | S — row C3 | Some tags shown inline, then a +N badge where N = 8 − tags shown. Cut-off: TBD – clarify (G7). | `<N/A>` | Medium | EP |
| TD-19 | 2.3 | Tags fit inline (2 tags) | Positive | L&D | `<N/A>` | `<NONE>` | S — row C1 | `cloud` and `security` both shown inline. No +N badge. | `<N/A>` | Medium | EP |
| TD-20 | 8.2 | No tags | Edge | L&D | `<N/A>` | `<NONE>` | S — row C5 | No +N badge. Cell empty or a dash: TBD – clarify (G18). C5 can only exist through migrated data; if no certification can have zero tags, this row doesn't apply (G21). | `<N/A>` | Low | EP |
| TD-21 | 8.1 | Longest certificate name allowed | Edge | L&D | `<N/A>` | `<NONE>` | S — row C7 (`B{Lmax}`, D3) | Other columns of C7 stay aligned and visible. Working assumption: no horizontal page scroll. Truncate vs wrap: TBD – clarify (G10). | `<N/A>` | Low | EP |
| TD-22 | 8.3 | No validity period | Edge | L&D | `<N/A>` | `<NONE>` | S — row C2 | C2 Validity shows an empty indicator, not a blank cell or "null". Which indicator: TBD – clarify (G9). | `<N/A>` | Low | EP |
| TD-23 | 3.1 | Initial load on a slow network | Positive | L&D | `<N/A>` | `<NONE>` | S + P5 | Loading skeleton shown in place of rows until data arrives. Working assumption: "Showing 0 of 0" or an empty state never flashes during loading. | `<N/A>` | Medium | Rule |
| TD-24 | 3.2 | Search on a slow network | Positive | L&D | `CK` | `<NONE>` | S + P5 | A loading indicator shows until 2 rows (C4, C5) appear. If search doesn't re-fetch, no indicator is needed: TBD – clarify (G5). | `<N/A>` | Medium | Rule |
| TD-25 | 4.1 | No certifications in the system | Edge | L&D | `<N/A>` | `<NONE>` | P3 | Empty state shown, not an empty table or error. Count reads "Showing 0 of 0". | Empty-state text TBD – clarify (G8) | High | EP |
| TD-26 | 4.2, 7.3 | Search matches nothing | Negative | L&D | `zzzqqq` | `<NONE>` | S | Empty state shown. Count reads "Showing 0 of 16". | Empty-state text TBD – clarify (G8) | High | EP |
| TD-27 | 4.3 | Filter by an issuer with no certifications | Negative | L&D | `<N/A>` | Udemy | S | Empty state shown. Count reads "Showing 0 of 16". If Udemy isn't listed, the row can't run: TBD – clarify (G17). | Empty-state text TBD – clarify (G8) | Medium | EP |
| TD-28 | 5.1 | Exact certificate name | Positive | L&D | `AWS Solutions Architect` | `<NONE>` | S | Only C1 shown. "Showing 1 of 16". | `<N/A>` | High | EP |
| TD-29 | 5.2, 5.6, 7.2 | Partial name | Positive | L&D | `CK` | `<NONE>` | S | Only C4 (CKA) and C5 (CKAD) shown. "Showing 2 of 16". | `<N/A>` | High | EP |
| TD-30 | 5.2 | Text from the middle of a name | Edge | L&D | `rchitec` | `<NONE>` | S | C1 shown if search matches anywhere in the name (contains), nothing if it matches only the start: TBD – clarify (G4). Working assumption: contains, "Showing 1 of 16". | `<N/A>` | Medium | EP |
| TD-31 | 5.3 | Tag shared by two certifications | Positive | L&D | `security` | `<NONE>` | S | Only C1 and C3 shown. "Showing 2 of 16". | `<N/A>` | High | EP |
| TD-32 | 5.3 | Tag shared by three certifications | Positive | L&D | `cloud` | `<NONE>` | S | Only C1, C4 and C6 shown. "Showing 3 of 16". | `<N/A>` | Medium | EP |
| TD-33 | 5.4 | Mixed case | Positive | L&D | `aws solutions ARCHITECT` | `<NONE>` | S | Only C1 shown. "Showing 1 of 16". | `<N/A>` | High | EP |
| TD-34 | 5.3 | Term matches both the name and a tag of the same certification | Edge | L&D | `agile` | `<NONE>` | S | C9 shown **once**, not twice. "Showing 1 of 16". | `<N/A>` | Medium | Rule |
| TD-35 | 5.5, 7.1 | Clear the search | Positive | L&D | `CK` → `<EMPTY>` | `<NONE>` | S | All 16 rows return. Count goes from "Showing 2 of 16" back to "Showing 16 of 16". | `<N/A>` | High | Rule |
| TD-36 | — | Whitespace-only search | Edge | L&D | `"␣␣␣"` | `<NONE>` | S | Either all 16 rows (spaces ignored) or "Showing 0 of 16": TBD – clarify (G4). Never an error. | `<N/A>` | Medium | EP |
| TD-37 | — | Non-breaking-space-only search | Edge | L&D | `{NBSP}{NBSP}` | `<NONE>` | S | Same result as TD-36. A different result means non-breaking spaces aren't trimmed. | `<N/A>` | Low | EP |
| TD-38 | — | Leading and trailing spaces | Edge | L&D | `"␣␣CK␣␣"` | `<NONE>` | S | Same as TD-29 if the term is trimmed ("Showing 2 of 16"); "Showing 0 of 16" if not: TBD – clarify (G4). | `<N/A>` | Medium | EP |
| TD-39 | 8.4 | `%` treated as a literal character | Security | L&D | `C%A` | `<NONE>` | S | "Showing 0 of 16" — no name or tag contains `c%a`. C4, C5, C8, C9 shown (e.g. "**C**K**A**", "**C**afé **A**cadémie") = `%` used as a wildcard (bug). Two or more characters, because one-character searches are ignored (G4). | `<N/A>` | High | EP |
| TD-40 | 8.4 | `_` treated as a literal character | Security | L&D | `A_S` | `<NONE>` | S | "Showing 0 of 16" — no name or tag contains `a_s`. C1, C6, C8 shown ("**AWS**", "Fundament**als**", tag "fran**çais**") = `_` used as a wildcard (bug). | `<N/A>` | High | EP |
| TD-41 | 8.4 | Apostrophe | Security | L&D | `O'Reilly` | `<NONE>` | S | Only C10 shown. "Showing 1 of 16". No error message. | `<N/A>` | High | EP |
| TD-42 | 8.4 | Regex characters | Security | L&D | `.*` | `<NONE>` | S | "Showing 0 of 16" and the empty state. No crash. All 16 rows = the term is used as a regex (bug). | `<N/A>` | Medium | EP |
| TD-43 | 8.4 | Unclosed bracket | Security | L&D | `[[` | `<NONE>` | S | "Showing 0 of 16". No crash or console error. (Two characters: a single `[` is ignored like any one-character search, G4.) | `<N/A>` | Low | EP |
| TD-44 | 8.4 | Script in the search box | Security | L&D | `<img src=x onerror=alert(1)>` | `<NONE>` | S | No alert or script runs. "Showing 0 of 16". If the empty state repeats the term, it shows as plain text. | `<N/A>` | High | EP |
| TD-45 | 8.4 | SQL injection in the search box | Security | L&D | `' OR '1'='1` | `<NONE>` | S | "Showing 0 of 16", not 16. No error message. | `<N/A>` | High | EP |
| TD-46 | 5.4 | Search without accents | Edge | L&D | `academie` | `<NONE>` | S | C8 shown if search ignores accents, nothing if not: TBD – clarify (G4). | `<N/A>` | Low | EP |
| TD-47 | 5.1 | Accented name | Positive | L&D | `Café` | `<NONE>` | S | Only C8 shown. "Showing 1 of 16". | `<N/A>` | Medium | EP |
| TD-48 | 5.3 | Accented tag | Positive | L&D | `français` | `<NONE>` | S | Only C8 shown. "Showing 1 of 16". | `<N/A>` | Low | EP |
| TD-49 | 8.4 | Very long search term | Boundary | L&D | `A{1000}` | `<NONE>` | S | "Showing 0 of 16" with no crash, or the input stops at its limit: TBD – clarify (G6). | `<N/A>` | Medium | BVA |
| TD-50 | 6.1, 6.2 | Search issuer: partial | Positive | L&D | `<N/A>` | Search issuer: `Lin` | S | Dropdown lists only Linux Foundation. | `<N/A>` | High | EP |
| TD-51 | 6.2 | Search issuer: different case | Positive | L&D | `<N/A>` | Search issuer: `aws` | S | Dropdown lists AWS. | `<N/A>` | Medium | EP |
| TD-52 | 6.2 | Search issuer: no match | Negative | L&D | `<N/A>` | Search issuer: `zzz` | S | No issuers listed. Message: TBD – clarify (G8). | No-match text TBD – clarify (G8) | Low | EP |
| TD-53 | 6.2 | Search issuer: script | Security | L&D | `<N/A>` | Search issuer: `<script>alert(1)</script>` | S | No alert or script runs. No issuers listed. | `<N/A>` | Medium | EP |
| TD-54 | 6.3, 6.7 | One issuer | Positive | L&D | `<N/A>` | AWS | S | Only C1 shown. "Showing 1 of 16". | `<N/A>` | High | EP |
| TD-55 | 6.3 | Issuer with three certifications | Positive | L&D | `<N/A>` | Linux Foundation | S | Only C4, C5 and C10 shown. "Showing 3 of 16". | `<N/A>` | Medium | EP |
| TD-56 | 6.4 | Two issuers | Positive | L&D | `<N/A>` | AWS + PMI | S | C1, C2 and C9 shown (OR). "Showing 3 of 16". AND logic would show 0 (G11). | `<N/A>` | High | Rule |
| TD-57 | 6.4 | All issuers selected | Boundary | L&D | `<N/A>` | All 9 issuers | S | All 16 rows. "Showing 16 of 16". | `<N/A>` | Medium | BVA |
| TD-58 | 6.5 | Select, then deselect | Positive | L&D | `<N/A>` | AWS → `<NONE>` | S | All 16 rows return. "Showing 16 of 16". | `<N/A>` | Medium | Rule |
| TD-59 | 6.6 | Issuer + search, with matches | Positive | L&D | `CK` | Linux Foundation | S | Only C4 and C5 shown (AND). "Showing 2 of 16". C10 is excluded because it doesn't match `CK` (G11). | `<N/A>` | High | Rule |
| TD-60 | 6.6 | Issuer + search, no overlap | Negative | L&D | `agile` | Linux Foundation | S | Empty state. "Showing 0 of 16" — `agile` only matches C9, which is PMI. | Empty-state text TBD – clarify (G8) | Medium | Rule |
| TD-61 | 9.1 | New issuer appears in Filter by Issuer — **run last** | Positive | L&D | `<N/A>` | `<N/A>` | S + P6: create issuer `Test Issuer Fresh` | Without reloading, Filter by Issuer lists `Test Issuer Fresh` (TBD – clarify how "immediately" works (G14)). Table still shows "Showing 16 of 16". Reset S after TD-62. | `<N/A>` | High | Rule |
| TD-62 | 9.2 | New issuer appears in Add New Certification — **run last** | Positive | L&D | `<N/A>` | `<N/A>` | S + P6: issuer from TD-61 | The issuer selector in the Add New Certification modal lists `Test Issuer Fresh`. | `<N/A>` | Medium | Rule |
| TD-63 | 9.3 | Link a user to a certification | Positive | L&D | `<N/A>` | `<NONE>` | S + P7: link U10 to C6 (expiry D0 + 365) | U10's profile lists Azure Fundamentals. C6 Holders changes from 0 to 1. Run TD-64 next to restore S. | `<N/A>` | High | Rule |
| TD-64 | 9.4 | Unlink the user | Positive | L&D | `<N/A>` | `<NONE>` | State after TD-63; P7: unlink U10 from C6 | U10's profile no longer lists Azure Fundamentals. C6 Holders returns to 0. | `<N/A>` | High | Rule |
| TD-65 | — | 1,000 certifications, no pagination | Edge | L&D | `CK` | `<NONE>` | P4 | Before search: "Showing 1000 of 1000" and every row can be scrolled to. After search: "Showing 2 of 1000". Working assumption: all rows load (D2). The API returns 40 per page, so this checks that the page loads beyond the first 40 (G22). | `<N/A>` | Low | Rule |
| TD-66 | 9.6 | Expiry one day inside the threshold (D0 + T − 1) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C13 | C13 shows Holders 1, Expiring Soon 1, Overdue 0. | `<N/A>` | High | BVA |
| TD-67 | 9.7 | Expired yesterday (D0 − 1) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C14 | C14 shows Expiring Soon 0 and Overdue 1. Holders = 0 if expired holders are left out (the rule observed on QA), 1 if they count: TBD – clarify (G3). Working assumption: 0. | `<N/A>` | High | BVA |
| TD-68 | 5.5, 6.6 | Clear the search while a filter is active | Edge | L&D | `CK` → `<EMPTY>` | Linux Foundation (kept) | S | The filter stays applied: C4, C5 and C10 shown. Count goes from "Showing 2 of 16" to "Showing 3 of 16", not 16. | `<N/A>` | Medium | Rule |
| TD-69 | 6.5, 6.6 | Deselect the filter while a search is active | Edge | L&D | `CK` (kept) | Linux Foundation → `<NONE>` | S | The search stays applied: only C4 and C5 shown. "Showing 2 of 16", not 16. | `<N/A>` | Medium | Rule |
| TD-70 | 5.1, 5.3 | Search does not match issuer names | Negative | L&D | `Linux` | `<NONE>` | S | "Showing 0 of 16" and the empty state. `Linux` is only an issuer name, and the AC limits search to certificate name and tag. Any rows = search also matches issuers. | `<N/A>` | Medium | EP |
| TD-71 | 5.3 | Partial tag | Edge | L&D | `secur` | `<NONE>` | S | C1 and C3 shown if tags match partially, nothing if only whole tags match: TBD – clarify (G4). Working assumption: partial, "Showing 2 of 16". | `<N/A>` | Medium | EP |
| TD-72 | 6.3 | Issuer name with special characters | Positive | L&D | `<N/A>` | `Test & Co. (Cert) #1` | S | The dropdown shows the name exactly as `Test & Co. (Cert) #1` (not `&amp;`). Only C13 shown. "Showing 1 of 16". | `<N/A>` | Medium | EP |
| TD-73 | 6.2 | Search issuer: accented issuer | Positive | L&D | `<N/A>` | Search issuer: `Acad` | S | Dropdown lists only `Académie Française`, with its accents shown correctly. | `<N/A>` | Low | EP |
| TD-74 | 6.2, 6.3 | Selected issuer hidden by the issuer search | Edge | L&D | `<N/A>` | Select AWS, then search issuer: `Lin` | S | AWS is hidden from the list but stays selected. The table still shows only C1, "Showing 1 of 16". | `<N/A>` | Medium | Rule |
| TD-75 | 3.2, 5.6 | Rapid typing | Edge | L&D | `C` then `CK` within 100 ms | `<NONE>` | S + P5 | The final table shows only C4 and C5, "Showing 2 of 16". Results for `C` never replace them, even if they arrive later (G5). | `<N/A>` | Medium | Rule |
| TD-76 | 2.3 | Exactly K tags (at the cut-off) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C15 | All K tags shown inline. No +N badge. K: TBD – clarify (G7). | `<N/A>` | Medium | BVA |
| TD-77 | 2.2 | K + 1 tags (one over the cut-off) | Boundary | L&D | `<N/A>` | `<NONE>` | S — row C16 | K tags shown inline, then a +1 badge. | `<N/A>` | Medium | BVA |
| TD-78 | — | Longest tag allowed | Edge | L&D | `<N/A>` | `<NONE>` | S — row C14 (`T{Lt}`, D3) | Other columns of C14 stay aligned and visible. Working assumption: no horizontal page scroll. | `<N/A>` | Low | EP |
| TD-79 | 2.4 | Large holder count | Edge | L&D | `<N/A>` | `<NONE>` | P4 — the certification with 1,000 holders | Holders shows 1,000 in full. Working assumption: not abbreviated (e.g. "1k") and not cut off. | `<N/A>` | Low | BVA |
| TD-80 | 2.1 | Validity filled in | Positive | L&D | `<N/A>` | `<NONE>` | S — row C1 | C1 Validity shows its value of 36 months. Display format (e.g. "36 months" or "3 years"): TBD – clarify (G9). | `<N/A>` | Medium | EP |
| TD-81 | — | Loading the certifications fails | Negative | L&D | `<N/A>` | `<NONE>` | S + P8 | No partial or old rows are shown. Working assumption: the page doesn't show the "no certifications" empty state, as if the system were empty. What it shows instead: TBD – clarify (G19). | TBD – clarify (G19) | Medium | Rule |

---

## B. Coverage Summary

### Rows per category

| Category | Rows | TD-IDs |
|----------|------|--------|
| Positive | 29 | TD-08 – TD-10, TD-18, TD-19, TD-23, TD-24, TD-28, TD-29, TD-31 – TD-33, TD-35, TD-47, TD-48, TD-50, TD-51, TD-54 – TD-56, TD-58, TD-59, TD-61 – TD-64, TD-72, TD-73, TD-80 |
| Boundary | 9 | TD-12 – TD-14, TD-49, TD-57, TD-66, TD-67, TD-76, TD-77 |
| Negative | 7 | TD-07, TD-26, TD-27, TD-52, TD-60, TD-70, TD-81 |
| Edge | 22 | TD-11, TD-15 – TD-17, TD-20 – TD-22, TD-25, TD-30, TD-34, TD-36 – TD-38, TD-46, TD-65, TD-68, TD-69, TD-71, TD-74, TD-75, TD-78, TD-79 |
| Security | 8 | TD-39 – TD-45, TD-53 |
| Role | 6 | TD-01 – TD-06 |
| **Total** | **81** | |

**By technique:** EP 41 · Rule 30 · BVA 10 · Pairwise 0 (not used: the inputs are independent, and the combinations that matter — issuer + search, and clearing one while the other stays active — are tested directly in TD-59, TD-60, TD-68, TD-69)
**By priority:** High 32 · Medium 37 · Low 12
**Rows whose expected result depends on an open question or working assumption:** 38 (TD-03 – TD-07, 11, 12, 14 – 18, 20 – 27, 30, 36, 38, 46, 49, 52, 56, 59 – 61, 65, 71, 75, 76, 78 – 81). Every row with a "Showing X of 16" count also depends on G12.

**Checked:** every search and filter result in §A was recomputed against seed dataset S (case-insensitive "contains" on name or tag, issuers combined with OR, issuer + search with AND), and all 29 match.

### Test-case traceability

All 41 test cases in `VGU-13149-certifications-page.md` map to at least one row.

| Test case | Rows |
|-----------|------|
| 1.1 – 1.4 Access | TD-01, TD-02, TD-03, TD-04 |
| 2.1 Columns and values | TD-08, TD-80 |
| 2.2 / 2.3 Tags overflow / fit | TD-18, TD-77 / TD-19, TD-76 |
| 2.4 Counts | TD-09 – TD-11, TD-16, TD-17, TD-79 |
| 3.1 / 3.2 Loading | TD-23 / TD-24, TD-75 |
| 4.1 – 4.3 Empty states | TD-25, TD-26, TD-27 |
| 5.1 Exact name | TD-28, TD-47, TD-70 |
| 5.2 Partial name | TD-29, TD-30 |
| 5.3 Tag | TD-31, TD-32, TD-34, TD-48, TD-70, TD-71 |
| 5.4 Case | TD-33, TD-46 |
| 5.5 Clear | TD-35, TD-68 |
| 5.6, 6.7, 7.1 – 7.3 "Showing" count | TD-01, TD-02, TD-26, TD-29, TD-35, TD-54, TD-75 |
| 6.1 / 6.2 Issuer dropdown and search | TD-50 / TD-50 – TD-53, TD-73, TD-74 |
| 6.3 – 6.6 Issuer filter | TD-54 – TD-60, TD-68, TD-69, TD-72, TD-74 |
| 8.1 – 8.3 Display edge cases | TD-21, TD-20, TD-22 |
| 8.4 Special characters | TD-39 – TD-45, TD-49 |
| 8.5 Session expiry | TD-07 |
| 9.1 / 9.2 New issuer | TD-61 / TD-62 |
| 9.3 / 9.4 Link / unlink | TD-63 / TD-64 |
| 9.5 – 9.7 Holder counts | TD-09, TD-12 – TD-15, TD-17, TD-66, TD-67 |
| — (matrix-only) | TD-05, TD-06 (API bypass, `CLAUDE.md` rule 1); TD-36 – TD-38 (whitespace); TD-65 (volume); TD-78 (longest tag); TD-81 (load failure, G19) |

### Fields and partitions covered

| Field | Partition / value | Rows |
|-------|-------------------|------|
| Role | L&D ✔ · Super Admin ✔ · Employee nav ✔ · Employee URL ✔ · Employee API ✔ · No token ✔ · Expired session ✔ | 01 – 07 |
| Search | Exact ✔ · Partial ✔ · Mid-word ✔ · Full tag ✔ · Partial tag ✔ · Issuer name (not matched) ✔ · Mixed case ✔ · Name + tag on one row ✔ · Clear ✔ · Whitespace / `{NBSP}` / padded ✔ · `%` ✔ · `_` ✔ · Quote ✔ · Regex ✔ · Script ✔ · SQL ✔ · Accents ✔ · Unicode ✔ · Long ✔ · No match ✔ · Rapid typing ✔ | 28, 29, 30, 31 – 32, 71, 70, 33, 34, 35, 36 – 38, 39, 40, 41, 42 – 43, 44, 45, 46, 47 – 48, 49, 26, 75 |
| Search issuer | Partial ✔ · Case ✔ · Accented issuer ✔ · No match ✔ · Script ✔ · Hides a selected issuer ✔ | 50, 51, 73, 52, 53, 74 |
| Issuer filter | None ✔ · One ✔ · Several ✔ · All ✔ · Deselect ✔ · Zero-certification issuer ✔ · Special characters ✔ · With search ✔ · Clear search, filter kept ✔ · Deselect, search kept ✔ | 01, 54 – 55, 56, 57, 58, 27, 72, 59 – 60, 68, 69 |
| Holder expiry date (each boundary isolated) | No expiry ✔ · D0 − 1 ✔ · D0 ✔ · D0 + T − 1 ✔ · D0 + T ✔ · D0 + T + 1 ✔ · Far future ✔ · Timezone ✔ | 10, 67, 14, 66, 12, 13, 09, 15 |
| Holders (derived count) | 0 ✔ · 1 ✔ · 3 ✔ · 1,000 ✔ · Duplicate link ✔ · Deactivated user ✔ · Link / unlink ✔ | 11, 10, 09, 79, 17, 16, 63 – 64 |
| Tags (list with cut-off) | 0 ✔ · Fits ✔ · K ✔ · K + 1 ✔ · 8 ✔ · Longest tag ✔ · Unicode ✔ | 20, 19, 76, 77, 18, 78, 48 |
| Name / validity display | Longest name ✔ · Validity filled ✔ · No validity ✔ | 21, 80, 22 |
| Volume / network | 0 certifications ✔ · 16 ✔ · 1,000 ✔ · Slow network ✔ · Load fails ✔ | 25, 01, 65, 23 – 24, 81 |

**Not applicable:**
- Form and upload checks (`CLAUDE.md` rules 4 and 5): the page has no form or upload.
- Email and phone: no such fields on this page.
- Sorting, pagination, export, edit and delete: not in the AC (`CLAUDE.md` rules 2 and 3), so no rows test them. TD-65 checks that all rows load because the AC doesn't mention pagination.

**Out of scope for this ticket:** Issuer name validation (empty, duplicate, length) belongs to VGU-13152. TD-61 and TD-62 only check that a new issuer shows up here.

---

## C. Open Questions

One list per ticket. **G** = a requirement gap, defined in the test-case file. **D** = a data-level question that only came up while choosing exact values, so it lives here.

Rows blocked by an open question use the **working assumption** until it's answered. Don't mark those rows passed or failed against the assumption alone. When a question is answered, set its status to *Answered*, note who answered and where, replace the working assumption with the real value, and re-base the affected rows.

### Requirement gaps (from the test cases)

| ID | Question (short form) | Working assumption until answered | Rows affected | Status |
|----|-----------------------|-----------------------------------|---------------|--------|
| G1 | Expiring Soon threshold; days or months; last day included? | T = 30 days. Seed dates are relative to T, so only T changes when answered | TD-09, TD-12, TD-13, TD-66 | Open |
| G2 | Is an expiry of today Expiring Soon or Overdue? | None. Only "exactly one of the two" is checked | TD-14, TD-15 | Open |
| G3 | Who counts as a holder (duplicate links, deactivated users, assigned-but-not-earned, expired)? | **Observed on QA:** holders with an issue date that haven't expired. Assigned-but-not-earned (no issue date) and expired holders are left out of Holders; expired ones count under Overdue. Duplicate links and deactivated users still unknown | TD-09, TD-16, TD-17, TD-67 | Open — observed rule awaiting confirmation |
| G4 | Search matching: contains vs starts-with, accents, partial tags, trimming, whitespace-only; same for Search issuer? | Contains, including partial tags; case-insensitive (AC); trimming and accents TBD | TD-30, TD-36 – TD-38, TD-46, TD-50, TD-51, TD-71, TD-73 | Open |
| G5 | When search runs, and does it re-fetch from the server? | None. Loading indicator only checked if a request is sent | TD-24, TD-75 | Open |
| G6 | Maximum search length | None | TD-49 | Open |
| G7 | How many tags show before +N (K) | None. Rows use K as a parameter | TD-18, TD-76, TD-77 | Open |
| G8 | Empty-state design and text | Check that an empty state appears, not its wording | TD-25 – TD-27, TD-52, TD-60, TD-70 | Open |
| G9 | Validity display format (entered in months per VGU-13151) and empty indicator | Any display that equals the entered months; any indicator other than a blank cell or "null" when empty | TD-22, TD-80 | Open |
| G10 | Long names: truncate or wrap | Layout must not break either way | TD-21 | Open |
| G11 | Several issuers = OR; issuer + search = AND? | As the test cases state (OR, AND) | TD-56, TD-59, TD-60, TD-68, TD-69 | Open |
| G12 | Is Y in "Showing X of Y" always the system total? | Yes (16 with seed S) | Every row with a "Showing" count | Open |
| G13 | What unauthorized users see; API status | API returns 401 / 403; UI outcome TBD | TD-03 – TD-06 | Open |
| G14 | How "immediately" works for a new issuer | Visible in the same tab without a manual reload | TD-61, TD-62 | Open |
| G15 | Other roles (PMT, HR, managers) | Only L&D and Super Admin. PMT unconfirmed per `CLAUDE.md` | TD-01 – TD-06 | Open |
| G16 | Session expiry: error or login redirect | None. Only "no data loaded" is checked | TD-07 | Open |
| G17 | Are zero-certification issuers listed in the filter? | Yes | TD-27 | Open |
| G18 | Empty Tags cell: blank or dash | Either, as long as there's no +N badge | TD-20 | Open |
| G21 | Can a certification with zero tags exist? (Tags are required in VGU-13151) | Yes, through Phase I migrated data only | TD-20 (and seed C5) | Open |
| G22 | The API pages at 40 (`page`, `size`); does the page load more than 40 certifications? | Yes — every certification can be reached on the page | TD-65 | Open |
| G23 | Are inactive certifications (`isActive: false`) listed, counted, searchable? | Not listed and not counted. Seed S has no inactive certifications, so no row tests this yet | — (no row until answered) | Open |
| G24 | Which holder statuses (IN_PROCESS / FAILED / COMPLETED) count toward Holders, Expiring Soon and Overdue? | Every linked holder counts, whatever the status. Seed S gives every holder the COMPLETED status, so it doesn't affect the seed rows | TD-09 – TD-17, TD-66, TD-67 | Open |
| G19 | What the page shows when loading fails | Not the "no certifications" empty state; no partial or old rows | TD-81 | Open |
| G20 | Is holder expiry stored per holder or calculated from issue date + Validity? | Stored per holder: set seed expiry dates directly | TD-09, TD-12 – TD-15, TD-66, TD-67 | Open |

### Data-level questions (new in this matrix)

| ID | Question | Working assumption until answered | Rows affected | Status |
|----|----------|-----------------------------------|---------------|--------|
| D1 | Which date decides "today" for the counts: Nepal time (UTC+05:45) or the server's UTC date? | Nepal date. Between 00:00 and 05:45 NPT the UTC date is still the previous day, so the counts would differ | TD-15 | Open |
| D2 | With no pagination in the AC, how many certifications must the page handle, and is there a load-time target? | All rows load and can be scrolled to; no time target | TD-65, TD-79 | Open |
| D3 | What are the longest certificate name (`Lmax`) and longest tag (`Lt`) the system allows? These limits belong to the Add New Certification ticket, so seed data C7 and C14 can't be created until they're known | None. No number is assumed | TD-21, TD-78 | Open |
