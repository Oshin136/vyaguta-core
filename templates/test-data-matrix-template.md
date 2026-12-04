<!--
TEMPLATE — Test-Data Matrix
Copy to test-data/VGU-{ticket}-test-data-matrix.md and fill in every {placeholder}.
Delete these HTML comments and any section marked "(if applicable)" that doesn't apply.
Reference examples:
- test-data/VGU-13152-test-data-matrix.md — form text field, file upload, roles
- test-data/VGU-13149-test-data-matrix.md — search, multi-select filter, dates, derived counts, display columns

Before you start:
- The ticket's test-case file must exist and must have an "Open Questions / Gaps" section (G1, G2 …).
  If it doesn't, add the gaps there first. Requirement questions belong in the test cases, not here.
- Read the AC through the test cases. Never invent a limit, format or behaviour the AC doesn't state.

Before you finish (review steps):
1. New input types: list every input type in this ticket that the reference examples don't have
   (e.g. a date picker, a dropdown, a rich-text field, a number field). For each one, check that
   its partitions and boundaries are covered. Where the rules in this template don't cover that
   type, add the missing rule to this template too, so the next ticket gets it.
2. Traceability: every test case with a data dimension has a row, and every D question has a row.
3. Recount §B against §A, and recompute every expected search / filter result against the seed data.
-->

# VGU-{ticket} — {Feature name}: Test Data Matrix

**Ticket:** VGU-{ticket} — {user story, one line}
**Source of rules:** `test-cases/VGU-{ticket}-{short-description}.md` + `CLAUDE.md` role definitions.
**Traceability:** The **TC Ref** column links each row to scenario IDs in the test-case file. `—` = a matrix-only row with no matching test case.
**Open questions:** Requirement gaps (G…) live in the test-case file. This file adds only data-level questions (D…). Both are listed with their working assumptions in §C.

---

## Input fields / parameters

<!--
One row per input: form field, file upload, search box, filter, query parameter, API body field, role.
Seed data that drives a displayed value (e.g. dates behind a count) is also an input.
"Not in AC" must cite a G or D ID — never a bare assumption.
-->

| # | Field | Type | Rules from AC | Not in AC (see §C) |
|---|-------|------|---------------|--------------------|
| F1 | **Role** (who acts) | Session / token | {who can / can't} | {G/D IDs} |
| F2 | **{Field}** | {Text / File / Select / Date / Number} | {stated rules only} | {G/D IDs} |

### Partitions and boundaries per field

<!--
Boundaries: min-1 / min / min+1 / max-1 / max / max+1.
If the limit is not in the AC, use a working assumption from §C and say so.
If a value has two plausible meanings (e.g. "2 MB" = 2,000,000 or 2,097,152 bytes),
add a boundary that tells them apart.

Per input type:
- Text field / search query: exact, partial, case, whitespace variants, special characters,
  wildcards (% _), regex characters, script, SQL injection, Unicode, accents, longest value.
  For search, also: a value from a field search should NOT match (e.g. issuer name),
  and rapid typing (responses arriving out of order).
- Multi-select: none / one / several / all, deselect, and how it combines with other controls.
  Include options with special characters, accents or long names.
- Date: one record per boundary value (each isolated), "today", far future, no date.
  Ask which timezone decides "today" (Nepal is UTC+05:45) and whether the date is
  stored or calculated from other values.
- List with a display cut-off (tags, chips): use a parameter for the cut-off (K)
  and test 0, K, K+1, and one item of maximum length.
- Derived value (count, total): seed data that gives a known result; test 0, 1, many,
  and a large number (display and formatting).
- Display-only column: test a filled value as well as an empty one.
- Pagination / page size: each page-size option and the default; first, middle and last page; a total that is an exact multiple of the page size and one with a remainder page; the row number (SN.) at the start of each page; a change of search, filter, card or page size while on a later page.
- Click filter (summary card, tab): each one; clicking the selected one again; going back to "All"; whether the other cards' counts change; combined with search and filters, and what clears it.
- Record id in the URL: an existing id, an id that doesn't exist, and each role's access to an existing one.
- Environment: empty system, normal, high volume, slow network, and loading failure.
-->

| Field | Valid partitions | Invalid partitions | Boundary values |
|-------|------------------|--------------------|-----------------|
| {Field} | {…} | {…} | {…} |

### Notation

<!-- Keep this table as-is. Add tokens only if the ticket needs new ones. -->

| Token | Meaning |
|-------|---------|
| `A{n}` | The letter `A` repeated *n* times. In Playwright: `'A'.repeat(n)` |
| `␣` | One ordinary space (U+0020), shown as `␣` so it's visible. Type a real space |
| `{NBSP}` | Non-breaking space, U+00A0 |
| `{TAB}` / `{LF}` | Tab (U+0009) / line feed (U+000A) |
| `<EMPTY>` | An empty string `""` that is sent or typed on purpose |
| `<NULL>` | JSON `null`, sent directly to the API. Not the text "null" |
| `<NONE>` | Nothing selected / no file attached |
| `<N/A>` | The column does not apply to this row |
| `<NO TOKEN>` | Request sent with no auth token |

Expand the tokens to real values before typing or sending the data.

### Preconditions

<!--
WHAT must exist before a row runs — not HOW to create it.
No invented accounts, emails or credentials. No seeding or file-padding instructions.
Seed data must not invent limits either: use a parameter (e.g. `A{Lmax}`) that cites a G/D ID.
Give each boundary its own record, so a result can only change because of the value under test.
Use different filler letters for long values (A{n}, B{n} …) so they can't match each other in search.
If any row changes shared data (creates, links, deletes), add a "Run order" note:
which rows restore it, and which must run last.
-->

Everything below must exist before the rows that use it are run. How to create it is environment setup and isn't covered here.

| ID | Item | Type | Specification | Used by |
|----|------|------|---------------|---------|
| P1 | {record name} | Seed record | {exact state that must exist} | TD-… |
| P2 | One user per role | Environment | Active users with the {roles} roles | All rows |
| P3 | {file name} | Fixture | {content, format, exact size in bytes} | TD-… |

---

## A. Test Data Matrix

<!--
Rules for rows:
- Every test case with a data dimension has at least one row (TC Ref).
- Every D question in §C has at least one row that tests it (or §C says why it can't yet).
- Within one boundary set, change only the value under test (same format, same role, same method).
- Each row uses unique data (e.g. a unique name), so rows don't depend on each other. Shared state goes in Preconditions.
  A row that changes shared data must restore it or be marked "run last".
- With several controls on one page (search + filter), test combinations of steps:
  clearing one while the other stays active, and the reverse.
- Expected results that aren't in the AC (e.g. "no horizontal scroll") are labelled "Working assumption".
- Recompute expected search / filter results against the seed data before publishing.
- Numeric columns hold numbers or `<N/A>` only. Put explanations in another column.
- Use tokens for empty / null / none / not-applicable. Never leave a cell blank.
- Whitespace partitions include space, `{NBSP}`, `{TAB}` and `{LF}`.
- Expected Result says exactly what and where (e.g. "listed in Filter by Issuer without a reload"),
  never "works correctly". Undefined behaviour = "TBD – clarify ({G/D ID})".
- Only test features the AC states. No invented edit, delete, export, sorting or notifications.
Columns: keep TD-ID, TC Ref, Scenario, Category, Role, Expected Result, Expected Message / Status Code,
Priority, Technique. Replace the middle columns with this ticket's inputs.
-->

| TD-ID | TC Ref | Scenario | Category | Role | {Input 1} | {Input 2} | … | Expected Result | Expected Message / Status Code | Priority | Technique |
|-------|--------|----------|----------|------|-----------|-----------|---|-----------------|-------------------------------|----------|-----------|
| TD-01 | {x.y} | {short description} | {Positive / Boundary / Negative / Edge / Security / Role} | {role} | {value} | {value} | … | {specific outcome} | {message or status, or TBD – clarify (ID)} | {High / Medium / Low} | {EP / BVA / Pairwise / Rule} |

---

## B. Coverage Summary

### Rows per category

| Category | Rows | TD-IDs |
|----------|------|--------|
| Positive | {n} | {…} |
| Boundary | {n} | {…} |
| Negative | {n} | {…} |
| Edge | {n} | {…} |
| Security | {n} | {…} |
| Role | {n} | {…} |
| **Total** | **{n}** | |

**By technique:** Pairwise {n} · BVA {n} · EP {n} · Rule {n}
**By priority:** High {n} · Medium {n} · Low {n}
**Rows whose expected result is fully "TBD – clarify":** {n} ({IDs}). Partly TBD: {IDs}.

<!-- Recount after every change. Every count must match the table in §A. -->

### Pairwise proof (if applicable)

<!-- Only if pairwise is used. List factors, show each pair is covered, and give the exhaustive count. -->

### Test-case traceability

<!--
Every test case with a data dimension maps to ≥ 1 row.
List test cases with no data dimension (e.g. "modal opens", "cancel") in one sentence instead.
-->

| Test case | Rows |
|-----------|------|
| {x.y} {title} | TD-… |
| — (matrix-only) | TD-… |

### Fields and partitions covered

| Field | Partition / value | Rows |
|-------|-------------------|------|
| {Field} | {partition} ✔ · {partition} ✔ | {…} |

**Not applicable:** {input categories this ticket doesn't have, e.g. "no date fields", and why}

**Out of scope for this ticket:** {required checks that belong to another ticket, with the ticket ID}

---

## C. Open Questions

One list per ticket. **G** = a requirement gap, defined in the test-case file. **D** = a data-level question that only came up while choosing exact values, so it lives here.

Rows blocked by an open question use the **working assumption** until it's answered. Don't mark those rows passed or failed against the assumption alone. When a question is answered, set its status to *Answered*, note who answered and where, replace the working assumption with the real value, and re-base the affected rows.

### Requirement gaps (from the test cases)

<!-- Short form only. The full question lives in the test-case file. Don't add new G items here. -->

| ID | Question (short form) | Working assumption until answered | Rows affected | Status |
|----|-----------------------|-----------------------------------|---------------|--------|
| G1 | {…} | {value used for now, or "None. Expected result is TBD"} | TD-… | Open |

### Data-level questions (new in this matrix)

<!--
Only questions that came up while choosing exact values (file extensions, byte definitions,
encoding, corrupt or empty files…). If it's about what the feature should do, it's a G item:
add it to the test-case file instead.
Every D item must have at least one row in §A, or say in "Rows affected" why it can't have one yet.

Questions to check every time (add them as G items in the test cases if the AC is silent):
- What happens when loading or saving fails?
- Are dates stored or calculated, and which timezone decides "today"?
- What are the longest values the system allows for any seeded text?
-->

| ID | Question | Working assumption until answered | Rows affected | Status |
|----|----------|-----------------------------------|---------------|--------|
| D1 | {…} | {…} | TD-… | Open |
