# DEF-3 — Issuer name is cut off at the first emoji, but the create response shows the full name

**Day 3 · Task 3d — structured defect.** Full report for **DEF-3**, which is one row in the API test pack (`api-test-packs/VGU-13148-certifications-api-test-pack.md` §6.3). Every field comes from evidence in this repo; anything not yet checked is labelled as such.

| Field | Content |
|---|---|
| **Title** | `[Add New Issuer][API] Issuer name with an emoji is saved cut off at the emoji, while the create response shows the full name` |
| **ID** | DEF-3 |
| **Ticket** | VGU-13152 (Add New Issuer), epic VGU-13148 |
| **Endpoints** | E3 `POST /api/core/certification-issuers`, E2 `GET /api/core/certification-issuers` |
| **Environment** | QA, `https://qa.vyaguta.lftechnology.com.np` |
| **Found** | 2026-11-30, API test run 5, by reading the issuer back through E2 |
| **Status** | Open. This repo doesn't record a Jira ticket for it yet |
| **Severity** | High: silent data loss, and the user is told it saved correctly |
| **Priority** | Not set. Decided at triage |

## Preconditions
1. Signed in as an L&D user (API token).
2. The create sends a valid PNG logo. QA rejects an issuer without one (DEF-1), so the 201 below confirms a logo was sent.

## Steps to reproduce
1. `POST /api/core/certification-issuers` as `multipart/form-data` with `name` = `API Test Emoji 🎓 <timestamp>` and `logo` = a valid PNG.
2. Note the status and `data.name` in the response.
3. `GET /api/core/certification-issuers` and find the new issuer by the `id` from step 2.

## Expected result
Which of these is right is open question VGU-13152 G4 (allowed characters):
- **either** 400 with a validation error, and nothing stored;
- **or** 201, and E2 returns the name exactly as sent.

Either way, never a success response for a value that wasn't stored.

## Actual result
- Step 1 → **201**, and `data.name` in the response is the full name, emoji included.
- Step 3 → issuer **id 18** is listed as `"API Test Emoji "`. Everything from the emoji on is lost, including the timestamp.

## Evidence
| Evidence | Where |
|---|---|
| Run 5 result: the emoji issuer read back through E2 | API test pack §7, Run results, run 5 |
| The stored record | Issuer id 18 on QA. It is still there: there is no delete endpoint |
| Why the database can't store it | DB schema notes SC2: the tables use `utf8mb3`, which can't store 4-byte characters, and emoji are 4 bytes in UTF-8 |
| **Not captured** | The raw request and response bodies weren't saved to the repo; no UI screenshot |

## Impact
- **Confirmed:** the stored name differs from what was sent, while the API reports success. Anyone creating an issuer with an emoji gets a different name from the one they saw confirmed.
- **Likely, not tested:** two names that differ only after an emoji (`AWS 🎓`, `AWS 🚀`) would both be stored as `AWS `, so the second would be refused as a duplicate of the first. Because the collation ignores trailing spaces (SC1), either would also clash with an existing plain `AWS`. The user would get a duplicate error for a name that looks unique.
- **Not checked yet:** certification names (E5), tag names, and how the UI shows the cut-off name.

## Probable layer
| Layer | Finding | Basis |
|---|---|---|
| **Database** | Contributes: the column character set can't hold emoji | Confirmed: schema SC2 |
| **API** | Contributes: it doesn't reject 4-byte characters, and its create response returns the request values instead of the stored record | Confirmed: response (step 1) vs E2 (step 3) |
| Exact mechanism | MySQL usually cuts a string at an unstorable character, with a warning instead of an error, when strict SQL mode is off. QA's SQL mode hasn't been checked | **Not confirmed** |

**To confirm the mechanism** (read-only, not run; needs the user's OK under the Database Rules):
```sql
SHOW VARIABLES LIKE 'sql_mode';
SELECT id, name, HEX(name) FROM certification_issuers WHERE id = ?;   -- ? = 18
```

## Possible fixes (for the team to decide)
- Store names as `utf8mb4`, so emoji are kept; or
- reject 4-byte characters with a 400 until then; and in either case
- return the stored record, not the request, in the create response.

## Retest
Repeat steps 1–3, and the same with a certification name (E5) and a tag name. Add an automated test for it under the next free API ID in the pack. There is none today.
