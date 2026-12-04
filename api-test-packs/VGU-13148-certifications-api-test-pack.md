# VGU-13148 — L&D Certifications Phase II: API Test Pack

**Tickets covered:** VGU-13149 (Certifications page), VGU-13151 (Add New Certification), VGU-13152 (Add New Issuer).
**Sources:** browser captures of QA (2026-11-29), `VGU-13149-test-data-matrix.md` (refs **VGU-13149 TD-nn**), `VGU-13152-test-data-matrix.md` (**VGU-13152 TD-nn**), the two test-case files, and VGU-13151's acceptance criteria (Jira).

## Status at a glance

| Part | Status |
|------|--------|
| Endpoints | ✅ All 5 captured from QA (§1) |
| Test design | ✅ 71 tests, API-01 – API-71 (§3) |
| Automation | ✅ In `tests/api-test/`, except 3 `fixme` (§7) |
| Read-only tests (L&D) | ✅ 34 / 34 pass — run 3, 2026-11-30 |
| Write tests (L&D) | ⚠ Run 5: 40 pass, **2 fail — real defects DEF-1, DEF-2**; a third defect (DEF-3) found by reading back. Super Admin / Employee rows skipped (§7) |
| Defects found | 🐞 3 (§6.3) |
| Super Admin / Employee tests | ✅ Read tests ran (runs 6 and 8): Super Admin can list; Employee gets 403 on both lists (API-05, API-25). ⏸ Write-side role tests (API-28, 44, 48, 59) not run |
| Error status codes | ✅ Confirmed for L&D writes: always 400, one error format (§2). Role (403) and expired-session codes still assumed |
| Open questions | ❓ 5 open: A2 (narrowed), A3, A4, A6, A9 (§5) |

---

## 1. Endpoints

Base URL: the QA environment (`VYAGUTA_BASE_URL` in `.env`; not kept in this repo). Backend: NestJS behind CloudFront. The logo is uploaded as part of E3; there is no separate upload endpoint (E4 is unused).

| ID | Method & path | Purpose | Request | Response (`200` / `201`) |
|----|---------------|---------|---------|--------------------------|
| E1 | `GET /api/core/certifications` | List certifications with counts | Query: `q` (search text), `issuerIds` (comma-separated, e.g. `1,3`), `page`, `size` (the UI sends `page=1&size=40`) | `{ data: [ { id, name, isActive, validityDuration, issuer: { id, name, logoUrl }, tags: [ { id, name } ], holders, expiringSoon, overdue } ], meta: { total, size, page } }` |
| E2 | `GET /api/core/certification-issuers` | Issuer list (Filter by Issuer, Add New Certification dropdown) | None (no paging) | `{ data: [ { id, name, logoUrl, certificationCount } ] }`, sorted by name |
| E3 | `POST /api/core/certification-issuers` | Create an issuer | `multipart/form-data`: `name` (text), `logo` (file, optional) | `201 { data: { id, name, logoUrl } }`; logo served from `qa-image…/certification/issuer/{id}.png` |
| E5 | `POST /api/core/certifications` | Create a certification | JSON: `{ name, issuerId, tags: ["Tag name", …], validityDuration }`. Tags are sent **by name**; the server creates new ones | `201 { data: { id, name, isActive, validityDuration, issuer, tags: [ { id, name } ] } }` |
| E6 | `GET /api/core/certification-tags` | All tags, for the tag input | None (suggestions are filtered in the browser) | `{ data: [ { id, name } ] }` |

**Auth:** the browser uses a session cookie; QA also accepts the token as `Authorization: Bearer …`, which the automated tests use.

---

## 2. Conventions

### Sessions

| Token | Meaning |
|-------|---------|
| `<SESSION_LD>` / `<SESSION_SA>` / `<SESSION_EMP>` | Valid session for an L&D / Super Admin / Employee test user |
| `<NO SESSION>` | No cookie and no `Authorization` header |
| `<EXPIRED SESSION>` | A session that was valid but has expired |
| `<NULL>`, `<EMPTY>`, `{NBSP}`, `A{n}` | Same meaning as in the test-data matrices |
| `{RT_TARGET}` | Response-time target — not defined (A4) |

Real cookies and tokens never go into this file or the repo. Captures belong in `api-captures/` (gitignored).

### Status codes

**Confirmed (2026-11-30):**
- `200` reads, `201` creates, `304` E6 when unchanged (ETag).
- `401` E1 and E2 with no session.
- `400` E1 with bad `issuerIds`, `page` or `size` (`abc`, `1,,3`, empty, `size=0`, `size=100000`, `page=0`).
- `200` with empty `data` for E1 with an unknown issuer ID.
- `403` HTML page from the firewall for attack-looking search text (N7) — also for an SQL-injection-looking issuer name on E3 (API-38).

**Write errors (runs 4 – 5, 2026-11-30).** Every rejected create returns **400** with one body format, `{ status, message, details, timestamp }` (A5):

| Situation | Assumed | **Actual** | Tests |
|-----------|---------|------------|-------|
| Validation error (empty / missing / whitespace name, missing issuer or tags, bad validity) | 400 | **400** | API-29 – 32, 50, 51, 53, 54 |
| Duplicate name (exact or other case), incl. parallel creates | 409 | **400** — no 409 is used | API-34, 35, 56, 57 |
| Unknown or non-numeric `issuerId` | 404 or 400 | **400** | API-52 |
| Wrong file type (GIF, PDF, SVG, text named `.png`) or wrong `Content-Type` | 415 or 400 | **400** | API-41, 42, 43 |
| File too large | 413 or 400 | **Not rejected** — see DEF-2 | API-40 |
| Write with no session | 401 | **401** | API-45, 60 |
| Employee reads certifications or issuers | 403 | **403** (run 6) | API-05, 25 |
| **Never acceptable for bad input** | **500** | **No 500 seen** | all |

**Still assumed:** expired session 401 (API-04); Employee writes 403 (API-44, 59 — write tests, not run with the Employee token yet).

### Every write test checks the side effect

After every create, check through E1 or E2 that **exactly** the expected records exist: one new record on success, none on failure.

### Test data

- QA holds shared data (2026-11-30: 15 certifications, 5 issuers, 42 tags). Check results by ID and name, not by total count. Counts from VGU-13149's seed dataset **S** (16 certifications, 9 issuers) only hold where S is seeded.
- VGU-13152 rows use the values and fixture files (P1 – P13) from its matrix.
- VGU-13151 rows use unique names `API Test Cert NN`; issuer and tag IDs come from E2 and E6.
- Records already left on QA by manual testing: issuer `Test issuer` (id 5), certification `This is test certiifcation` (id 28). There is no delete endpoint.

---

## 3. Tests

**Source** = matrix row, test case or AC the test comes from. **Waiting on:**
- `—` — ready to run.
- `— (confirm …)` — ready to run; the first run records the real value, which replaces the assumption.
- `Seed S` — needs seed dataset S.
- A G / D / A ID — can run, but pass / fail waits on that question.

### 3.1 E1 — `GET /api/core/certifications` (VGU-13149)

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-01 | Positive | VGU-13149 TD-01 | `<SESSION_LD>` | `?page=1&size=40` | 200 | `data` has one item per certification (16 with seed S); `meta.total` = that number | — |
| API-02 | Positive | VGU-13149 TD-02 | `<SESSION_SA>` | `?page=1&size=40` | 200 | Same as API-01 | — |
| API-03 | Auth | VGU-13149 TD-06 | `<NO SESSION>` | `?page=1&size=40` | 401 | No certification data in the body | — (401 confirmed) |
| API-04 | Auth | VGU-13149 TD-07 | `<EXPIRED SESSION>` | `?page=1&size=40` | 401 | No certification data | — (confirm status) |
| API-05 | Authorisation | VGU-13149 TD-05 | `<SESSION_EMP>` | `?page=1&size=40` | 403 | No certification data | — (403 confirmed, run 6) |
| API-06 | Schema | VGU-13149 TD-08, TD-80, TD-22 | `<SESSION_LD>` | `?page=1&size=40` | 200 | Every item has `id`, `name` (string), `isActive` (boolean), `validityDuration` (months, or the "no expiration" value — likely `null`, confirmed by API-49), `issuer {id, name, logoUrl}`, `tags [{id, name}]`, `holders`, `expiringSoon`, `overdue` (whole numbers ≥ 0); `meta {total, size, page}` | — |
| API-07 | Data integrity | VGU-13149 TD-09 | `<SESSION_LD>` | `?q=AWS Solutions Architect` | 200 | C1: `expiringSoon` 1, `overdue` 1; `holders` is 2 if the expired holder is left out, 3 if it counts (recorded, not asserted) | Seed S; G3 (13149) |
| API-08 | Boundary | VGU-13149 TD-12 – TD-14, TD-66, TD-67 | `<SESSION_LD>` | `?page=1&size=40` | 200 | `expiringSoon` / `overdue` for C3, C4, C5, C13, C14 match the matrix rows | Seed S, G1, G2 |
| API-09 | Data integrity | VGU-13149 TD-16, TD-17 | `<SESSION_LD>` | `?page=1&size=40` | 200 | `holders` for C11 and C12 match G3's answer | Seed S, G3 |
| API-10 | Positive | VGU-13149 TD-29, TD-33 | `<SESSION_LD>` | `?q=CK&page=1&size=40` | 200 | Only C4, C5; `meta.total` 2 | Seed S |
| API-11 | Security | VGU-13149 TD-39, TD-40 | `<SESSION_LD>` | `?q=` a term with `%` between two real words (e.g. `AWS%Practitioner`), then one with `_` replacing a real letter (e.g. `A_S`) | 200 | Only certifications that literally contain the term (usually none). Matches a wildcard would produce = not escaped (bug). Terms are 2+ characters because of N6 | — |
| API-12 | Security | VGU-13149 TD-45 | `<SESSION_LD>` | `?q=' OR '1'='1` (URL-encoded) | 403 (firewall) or 200 | Blocked by the firewall (N7), or `data` holds only literal matches; never 500 | — |
| API-13 | Security | VGU-13149 TD-44 | `<SESSION_LD>` | `?q=<img src=x onerror=alert(1)>` (URL-encoded) | 403 (firewall) or 200 | Blocked by the firewall (N7), or a JSON response; never an HTML page from the app | — |
| API-14 | Positive | VGU-13149 TD-54, TD-56 | `<SESSION_LD>` | `?issuerIds={AWS}`; then `?issuerIds={AWS},{PMI}` | 200 | C1; then C1, C2, C9 (OR — seen on QA: counts add up) | Seed S |
| API-15 | Positive | VGU-13149 TD-59 | `<SESSION_LD>` | `?q=CK&issuerIds={Linux Foundation}` | 200 | Only C4, C5 (AND) | Seed S |
| API-16 | Negative | — | `<SESSION_LD>` | `?issuerIds=999999` | 200 with empty `data`, or 400 / 404 | Never 500 | A5 |
| API-17 | Negative | — | `<SESSION_LD>` | `?issuerIds=abc`, then `?issuerIds=1,,3`, then `?issuerIds=` | 400, or 200 ignoring bad values | Never 500 | A5 |
| API-18 | Boundary | VGU-13149 TD-49 | `<SESSION_LD>` | `?q=A{1000}` | 200 or 400 | Never 500 | G6 |
| API-19 | Idempotency | — | `<SESSION_LD>` | Same GET twice | 200, 200 | Identical bodies; no data changed | — |
| API-20 | Response time | VGU-13149 TD-65 | `<SESSION_LD>` | `?page=1&size=40`; seed S, then volume dataset P4 | 200 | Record the time. Baseline: 280 – 420 ms on QA | A4, D2 |
| API-64 | Pagination | N1 | `<SESSION_LD>` | `?page=2&size=40` with more than 40 certifications | 200 | The next certifications, no overlap with page 1; `meta.page` 2 | G22 (13149) |
| API-65 | Pagination | N1 | `<SESSION_LD>` | `?page=999&size=40` | 200 | `data` empty; `meta.total` unchanged | G22 (13149) |
| API-66 | Boundary | N1 | `<SESSION_LD>` | `size=0`, `size=-1`, `size=1`, `size=100000`, `page=0`, `page=-1` (one per request) | 400, or 200 with a sensible default / cap | Never 500; a huge `size` doesn't return the whole table if a cap is intended | G22 (13149) |
| API-67 | Data integrity | N2 | `<SESSION_LD>` | `?issuerIds={AWS}` | 200 | `meta.total` = number of AWS certifications (filtered total). Record that the API gives no system-wide total for "Showing X of **Y**" | G12 |
| API-68 | Data integrity | N3 | `<SESSION_LD>` | `?page=1&size=40` with one certification set inactive | 200 | Per G23 (13149): either left out, or returned with `isActive: false` | G23 (13149) |
| API-71 | Boundary | N6 | `<SESSION_LD>` | `?q=` one letter that appears in no name or tag | 200 | Records the observed behaviour: every certification is returned (search ignored below 2 characters) | G4 (13149) |

### 3.2 E2 — `GET /api/core/certification-issuers`

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-21 | Positive | VGU-13149 TD-50 | `<SESSION_LD>` | — | 200 | Every issuer, sorted by name | — |
| API-22 | Data integrity | VGU-13149 TD-72, TD-73 | `<SESSION_LD>` | — | 200 | `Test & Co. (Cert) #1` and `Académie Française` returned byte-for-byte (no `&amp;`, accents intact) | Seed S |
| API-23 | Data integrity | VGU-13149 TD-27 | `<SESSION_LD>` | — | 200 | Issuers with zero certifications are listed with `certificationCount: 0` (seen on QA); counts match E1 filtered by that issuer | — |
| API-24 | Auth | — | `<NO SESSION>` | — | 401 | No issuer data | — (401 confirmed) |
| API-25 | Authorisation | — | `<SESSION_EMP>` | — | TBD | The issuer list may be used outside L&D (e.g. profile pages), so 403 isn't certain | A6 |
| API-26 | Schema | — | `<SESSION_LD>` | — | 200 | Each item: `id`, `name`, `logoUrl` (empty or null when no logo — confirm on first run), `certificationCount` | — |

### 3.3 E3 — `POST /api/core/certification-issuers` (VGU-13152)

Body is `multipart/form-data` with fields `name` and `logo`.

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-27 | Positive | VGU-13152 TD-03 | `<SESSION_LD>` | `name=Test Issuer Gamma`, no `logo` | 201 | `{ data: { id, name, logoUrl } }`; `logoUrl` empty/null; exactly 1 new issuer in E2 | — (confirm `logoUrl`) |
| API-28 | Positive | VGU-13152 TD-04, TD-02 | `<SESSION_SA>` | `name=Test Issuer Delta`, `logo` = P3 PNG; then a new name with a P3 JPG | 201 each | `logoUrl` loads and shows the uploaded image. For the JPG, check what the `.png` URL actually serves | A9 |
| API-29 | Negative | VGU-13152 TD-15 | `<SESSION_LD>` | `name=` (empty) | 400 | No new issuer | — (400 confirmed, runs 4 – 5) |
| API-30 | Negative | VGU-13152 TD-16, TD-45, TD-46 | `<SESSION_LD>` | `name` = `"   "`, then `{NBSP}{NBSP}{NBSP}`, then `{TAB}{LF}` | 400 each | No new issuer — the server-side check the UI can't prove | G3 (13152) |
| API-31 | Negative | — | `<SESSION_LD>` | `name` field left out entirely | 400 | No new issuer | — (400 confirmed, runs 4 – 5) |
| API-32 | Negative | VGU-13152 TD-17 | `<SESSION_LD>` | Same create sent as JSON `{ "name": null }` instead of multipart | 400 | No new issuer; never 500 | — (400 confirmed, runs 4 – 5) |
| API-33 | Boundary | VGU-13152 TD-10, TD-11 | `<SESSION_LD>` | `name=A{N}`, then `name=A{N+1}` | 201, then 400 | Exactly 1 new issuer | G1 (13152) |
| API-34 | Duplicate | VGU-13152 TD-18, TD-19 | `<SESSION_LD>` | `name=Test issuer` (exists on QA, id 5); then `name=TEST ISSUER` | 400 (run 5; 409 assumed before); then per G2 | No second record | G2 (13152) |
| API-35 | Concurrency | VGU-13152 TD-38 | `<SESSION_LD>` ×2 | Same new name, sent in parallel | One 201, one 400 (run 5; 409 assumed before) | Exactly 1 record | — (confirm status) |
| API-36 | Idempotency | VGU-13152 TD-36, TD-37 | `<SESSION_LD>` | Same valid request sent twice (a retry after a timeout — create takes ~1.2 s, so retries are plausible) | 201, then 400 (run 5; 409 assumed before) | Exactly 1 record | — |
| API-37 | Security | VGU-13152 TD-30 | `<SESSION_LD>` | `name=<script>alert('API37')</script>` | 201 or 400 | If stored, E2 returns it as literal text in JSON | G4 (13152) |
| API-38 | Security | VGU-13152 TD-31 | `<SESSION_LD>` | `name=Test'); DROP TABLE issuers;--` | 201 or 400 | E2 still returns every issuer; never 500 | — |
| API-39 | Security | — | `<SESSION_LD>` | Extra form fields: `id=1`, `certificationCount=99`, `logoUrl=https://example.com/x.png` | 201 or 400 | Extra fields ignored: new ID assigned by the server, count 0, logo URL not taken from the request | — |
| API-40 | Boundary | VGU-13152 TD-12 – TD-14, TD-44 | `<SESSION_LD>` | `logo` = P4 / P5 files: 2,097,151 / 2,097,152 / 2,097,153 / 2,000,001 bytes | 201 / 201 / 413 or 400 / per D2 | Rejected uploads leave no issuer and no stored file | D2 (13152) |
| API-41 | Negative | VGU-13152 TD-23, TD-24, TD-32 | `<SESSION_LD>` | `logo` = P6 GIF, PDF; P10 SVG | 400 each | No issuer, no stored file | — (400 confirmed, runs 4 – 5) |
| API-42 | Security | VGU-13152 TD-26 | `<SESSION_LD>` | `logo` = P9 (text file named `.png`, part `Content-Type: image/png`) | 400 | Rejected by content, not by the name or declared type — the API can prove this, the UI can't | D3 (13152) |
| API-43 | Negative | — | `<SESSION_LD>` | Multipart body with a wrong `Content-Type` header (e.g. `text/plain`) | 400 | No issuer | — (400 confirmed, runs 4 – 5) |
| API-44 | Authorisation | VGU-13152 TD-34 | `<SESSION_EMP>` | Valid body | 403 | No issuer | — (confirm status) |
| API-45 | Auth | VGU-13152 TD-35, TD-40 | `<NO SESSION>`, then `<EXPIRED SESSION>` | Valid body | 401 each | No issuer | — (401 confirmed for no session, runs 4 – 5; expired session not automated, as API-04) |
| API-46 | Schema | — | `<SESSION_LD>` | Valid body; then an invalid one | 201; 400 | Success body is `{ data: { id, name, logoUrl } }` (confirmed); error bodies use one consistent format | A5 |

### 3.4 E5 / E6 — `POST /api/core/certifications`, `GET /api/core/certification-tags` (VGU-13151)

E5 body is JSON: `{ name, issuerId, tags: [names], validityDuration }`. VGU-13151 has no test cases or matrix in this repo, so **Source** is its acceptance criteria (AC) or the captures.

| ID | Category | Source | Session | Request | Expected status | Expected body / side effect | Waiting on |
|----|----------|--------|---------|---------|-----------------|-----------------------------|------------|
| API-47 | Positive | AC | `<SESSION_LD>` | `{ name: "API Test Cert 01", issuerId: {existing}, tags: ["Agile", "API New Tag 01"], validityDuration: 36 }` | 201 | **Schema (strict):** body is exactly `{ data: { id, name, isActive, validityDuration, issuer: { id, name, logoUrl? }, tags: [ { id, name } ] } }` — no missing or extra fields. **Echo:** name, issuer, validity 36, `isActive: true`, both tags; the existing tag keeps its ID. `API New Tag 01` appears in E6 with the returned ID. **Read-back (E1):** exactly one record with that name, matching the input field by field (ID, name, issuer, validity, active, tags), with `holders` 0, `expiringSoon` 0, `overdue` 0 | — |
| API-48 | Positive | AC | `<SESSION_SA>` | Same, name `API Test Cert 02` | 201 | 1 new certification; body passes the strict schema | — |
| API-49 | Positive | AC | `<SESSION_LD>` | `validityDuration` left out; then `validityDuration: null` | 201 each | Stored as "no expiration"; E1 shows the same `validityDuration` as C2 | — (confirm how blank is stored) |
| API-50 | Negative | AC | `<SESSION_LD>` | `name: ""`; then `name` left out | 400 each | No new certification | — (400 confirmed, runs 4 – 5) |
| API-51 | Negative | AC | `<SESSION_LD>` | `issuerId` left out | 400 | No new certification | — (400 confirmed, runs 4 – 5) |
| API-52 | Negative | — | `<SESSION_LD>` | `issuerId: 999999`; then `issuerId: "abc"` | 400 | No new certification; never 500 | — (400 confirmed, runs 4 – 5) |
| API-53 | Negative | AC; VGU-13149 G21 | `<SESSION_LD>` | `tags: []`; then `tags` left out | 400 each | No new certification. Proves zero-tag certifications can't be created through the API either (VGU-13149 G21) | — (400 confirmed, runs 4 – 5) |
| API-54 | Boundary | — | `<SESSION_LD>` | `validityDuration` = `0`, `-1`, `1.5`, `9999`, `"36"` (one per request) | TBD each | Never 500 | A2 |
| API-55 | Data integrity | Capture (tags by name) | `<SESSION_LD>` | `tags: ["Agile", "agile", "", "  "]` | 201 or 400 | If 201: linked to the **existing** `Agile` tag (no new `agile`), no empty tags created, no 500 | A3 |
| API-56 | Duplicate | — | `<SESSION_LD>` | Same name as API-47 | 400 (run 5; 409 assumed before) | Rejected cleanly (not 500); exactly 1 certification with that name | — (400 confirmed, runs 4 – 5) |
| API-57 | Concurrency | — | `<SESSION_LD>` ×2 | Same new name, sent in parallel | One 201, one 400 (run 5; 409 assumed before) | Exactly 1 record; never 500 | — (confirm status) |
| API-58 | Security | — | `<SESSION_LD>` | `name` and a tag = `<script>alert('API58')</script>` | 201 or 400 | If stored, E1 and E6 return literal text | — |
| API-59 | Authorisation | AC | `<SESSION_EMP>` | Valid body | 403 | No new certification | — (confirm status) |
| API-60 | Auth | — | `<NO SESSION>` | Valid body | 401 | No new certification | — (401 confirmed for no session, runs 4 – 5; expired session not automated, as API-04) |
| API-61 | Integration | AC ("immediately updates") | `<SESSION_LD>` | After API-47: E1, then E2 | 200 | E1 includes the new certification; E2's `certificationCount` for that issuer is one higher (the UI re-fetches both) | — |
| API-62 | Schema | — | `<SESSION_LD>` | Valid body; then an invalid one | 201; 400 | Success body matches the captured shape; error format matches API-46 | A5 |
| API-63 | Positive | Capture | `<SESSION_LD>` | `GET …/certification-tags`; then again with `If-None-Match: {ETag}` | 200; then 304 | Every tag has `id`, `name`; tags created in API-47 appear; the second call returns 304 when nothing changed | — |
| API-69 | Security | — | `<SESSION_LD>` | Extra fields in E5: `id: 1`, `isActive: false`, `holders: 50` | 201 or 400 | Extra fields ignored: server assigns the ID, `isActive` stays the default, `holders` 0 | G23 (13149) |
| API-70 | Boundary | VGU-13149 TD-21, TD-78 | `<SESSION_LD>` | `name: "A{N}"`; `tags: ["T{N}"]` (longest allowed); then one character more | 201; then 400 | Answers VGU-13149 D3 (longest name and tag) | D3 (13149) |

---

## 4. Coverage

| Category | Tests |
|----------|-------|
| Positive | API-01, 02, 10, 14, 15, 21, 27, 28, 47, 48, 49, 63 |
| Negative | API-16, 17, 29 – 32, 41, 43, 50 – 53 |
| Boundary | API-08, 18, 33, 40, 54, 66, 70, 71 |
| Auth (authentication) | API-03, 04, 24, 45, 60 |
| Authorisation (role) | API-05, 25, 44, 59 |
| Duplicate | API-34, 56 |
| Idempotency | API-19, 36 |
| Concurrency | API-35, 57 |
| Schema | API-06, 26, 46, 62 |
| Response time | API-20 |
| Pagination | API-64, 65 |
| Security (injection, upload bypass, extra fields) | API-11 – 13, 37 – 39, 42, 58, 69 |
| Data integrity / integration | API-07, 09, 22, 23, 55, 61, 67, 68 |

| Readiness | Count |
|-----------|-------|
| Ready to run | 37 (16 of them record the real status on their first run) |
| Need seed dataset S only | 5 |
| Can run, but pass / fail waits on an open question | 29 |
| **Total** | **71** |

---

## 5. Open questions

New to the API pack:

| ID | Question | Working assumption | Tests affected |
|----|----------|--------------------|----------------|
| A2 | What `validityDuration` values are allowed? **Run 5:** `0`, `-1`, `1.5`, `9999` and `"36"` are all rejected with 400 — so there is a maximum below 9999, but what is it? | Whole numbers from 1 up to an unknown maximum | API-54 |
| A3 | Are tags matched to existing ones case-insensitively? Are duplicates merged and empty tags rejected? | Case-insensitive match; duplicates merged; empty tags rejected | API-55 |
| A4 | What response-time target applies to each endpoint? | None — record times. Baseline: reads 250 – 420 ms, create issuer ~1.2 s | API-20 |
| A6 | Can an Employee read the issuer list (e.g. for profile pages)? | Unknown. QA returns 403 today (run 6) — needs a product answer on whether that's intended | API-25 |
| A9 | Logos are always stored as `{id}.png`. Is a JPG converted to PNG, or saved with a `.png` name and JPG content? | Converted | API-28 |

**Answered:**
- A1 — observed, not confirmed by product: the API rejects a duplicate certification name cleanly with 400 (API-56, 57). Whether that is the intended rule stays a question for the team.
- A5 — one error body format for both create endpoints, `{ status, message, details, timestamp }`, with 400 for every validation, duplicate and bad-ID error (API-46, 62, run 5).

**Requirement gaps from the test-case files that block tests here:** VGU-13149 G1 – G4, G6, G12, G13, G21 – G24 and D2, D3; VGU-13152 G1 – G4, G10 and D2, D3. (Pagination and `isActive`, first raised here, are now VGU-13149 G22 and G23.)

---

## 6. Findings

### 6.1 Questions the captures answered

| Question | Answer | Source |
|----------|--------|--------|
| VGU-13149 **G5** — does search re-fetch? | **Yes.** Search is server-side: `GET …/certifications?q=…` | Capture |
| VGU-13149 **G11** — several issuers = OR? | **Yes at the API.** `issuerIds=1` → 10, `1,3` → 12, `1,3,2` → 14 | Capture |
| VGU-13149 **G14** / VGU-13152 **G8** — how "immediately" works | After a create, the page **re-fetches** E1 and E2 in the same tab. Other tabs or users see it only after they reload | Capture |
| VGU-13149 **G17** — zero-certification issuers listed? | **Yes at the API:** E2 returned `Test issuer` with `certificationCount: 0` | Capture |
| VGU-13149 **G20** — Validity unit | `validityDuration` is in **months** (matches VGU-13151). Whether expiry is stored per holder is still open | Capture |
| VGU-13151 — how tags are sent | **By name.** The server creates any new tag and returns it with an ID | Capture |

### 6.2 From the captures and test runs

| # | Finding | Why it matters |
|---|---------|----------------|
| N1 | **E1 is paginated** (`page`, `size`; the UI asks for 40). The AC doesn't mention pagination | With more than 40 certifications, does the UI load the rest or silently show 40? → VGU-13149 G22 |
| N2 | **`meta.total` is the filtered total**, not the system total | "Showing X of **Y**" needs another source if Y is the system total → VGU-13149 G12 |
| N3 | **Certifications have an `isActive` flag**, not in any AC | Are inactive ones listed, counted, searchable? → VGU-13149 G23 |
| N4 | **Logos are always stored as `{id}.png`**, though JPG is allowed | → A9 |
| N5 | **Creating an issuer takes ~1.2 s**; reads 250 – 420 ms (700 ms on the first automated run) | Baseline for API-20 (A4) |
| N6 | **One-character searches are ignored** — `q=q`, `q=%` return everything. From 2 characters, search works and treats `%` and `_` literally | Not in the AC → VGU-13149 G4. Tests now use 2+ character terms |
| N7 | **A web application firewall blocks attack-looking input** (`<img … onerror=…>`, `' OR '1'='1`) with an HTML `403` before it reaches the app | The app's own handling of these strings can't be tested from outside. `O'Reilly`, `Developer's` pass through |
| N8 | **An upper-case copy of an existing name is rejected with 400** for both issuers and certifications (API-34, API-56): QA treats duplicates as case-insensitive. Schema hint: VGU-13148 SC1 | Not in the AC. VGU-13152 G2 stays **open** until product answers. API-34 still waits on G2 |

### 6.3 Defects (write tests, runs 4 – 5, 2026-11-30)

| ID | Test | Steps | Expected | Actual | Severity |
|----|------|-------|----------|--------|----------|
| DEF-1 | API-27 | `POST /certification-issuers` with a valid `name` and no `logo` | 201 — the logo is optional (VGU-13152 TC 3.5) | 400 `"Image is required"`. An issuer can't be created without a logo | High — contradicts the AC; blocks a documented flow |
| DEF-2 | API-40 | Upload a 2,097,153-byte PNG logo (2 MB + 1 byte) | 400 — over the 2 MB limit | 201 — accepted. The size limit isn't enforced by the API (the UI may still check it). Upper limit, if any, unknown | Medium — server-side limit missing; files over 2 MB can be stored by calling the API directly |
| DEF-3 | Run 5 (no automated test now). Full report: `defects/VGU-13152-issuer-name-emoji-truncated-defect.md` | Create an issuer named `API Test Emoji 🎓 <timestamp>` | Either 400, or the exact name stored | 201, and the response shows the full name, but E2 lists it as `"API Test Emoji "` — everything from the emoji on is missing (issuer id 18, seen once, run 5). **Probable, not confirmed:** the create response echoes the request rather than what was saved, and the database cut the name. Certification and tag names not checked yet | High — silent data loss; the API reports success (201). UI not checked |

These were found on QA. They aren't logged in Jira yet.

---

## 7. Automation (Playwright)

The §3 tests are automated in `tests/api-test/` (Playwright, TypeScript, pnpm). Test names start with the IDs above.

| File | Covers | Writes to QA? |
|------|--------|---------------|
| `certifications.read.spec.ts` | E1: API-01 – 20, 64 – 68, 71; seed-S rows API-07 – 09 | No |
| `issuers-and-tags.read.spec.ts` | E2, E6: API-21 – 26, 63 | No |
| `issuers.create.spec.ts` | E3: API-27 – 46 | **Yes** — skipped unless `API_WRITE=1` |
| `certifications.create.spec.ts` | E5: API-47 – 62, 69, 70 | **Yes** — skipped unless `API_WRITE=1` |
| `tests/db-test/certification-tags.create.spec.ts` | E5 checked in the database: DB-01 (§8). Separate Playwright project `db`: run with `pnpm test:db`, not part of `pnpm test:api` | **Yes** — skipped unless `API_WRITE=1` and `DB_CHECKS=1` |
| `support/api.ts`, `assertions.ts`, `test-data.ts` | Shared code for the specs: API calls and role clients, checks, test data. What each file holds: `.claude/rules/api-tests.md` | — |
| `auth/auth.ts` (repo root, shared with DB and UI tests) | Roles, login and tokens | — |
| `utils/db/db.ts`, `db-queries.ts` | Read-only DB connection and guard, `DB_CHECKS` switch; the queries the DB tests use | — |

**Shared QA data:** read tests check properties, not fixed counts (e.g. "every result contains the search term, and nothing that contains it is missing"), so they pass on any data. Seed-S counts run only with `SEED_S=1`.

**Not automated (`fixme`):** API-04 (needs an expired session), API-33 (needs the issuer name limit, VGU-13152 G1), API-70 (needs the name and tag limits, VGU-13149 D3).

### How to run

1. Credentials per role: set `VYAGUTA_TOKEN_<ROLE>` in `.env` (the role token used by `/api/auth/authorize`; recommended). Without one, a `VYAGUTA_REFRESH_<ROLE>` refresh token or a fixed token also works (see `.env.example`).
2. Read-only tests: `pnpm test:api`. Roles with no credentials are skipped.
3. Write tests create records on QA that can't be deleted. Only when that's acceptable: set `API_WRITE=1`, then `pnpm test:api`.
4. Report: `pnpm exec playwright show-report`.

**Tokens** (`auth/auth.ts`):
- Start of each run: a new access + refresh token from `GET /api/auth/authorize?clientId=lms&token=<role token>`. Without a role token, a new access token from the saved refresh token.
- Within 60 s of expiry, or after a 401: a new access token from `POST /api/auth/token` with `{ clientId: "lms", refreshToken }` (the same call the QA frontend makes). A request that got a 401 is retried once, and the test gets an `auth-refresh` annotation.
- If the refresh token is rejected: `/authorize` again. If that fails too, every test for that role fails with a message naming the setting to fix.

**Credentials, in order of use:** `VYAGUTA_TOKEN_<ROLE>` → `VYAGUTA_REFRESH_<ROLE>` → fixed `VYAGUTA_AUTH_<ROLE>` / `VYAGUTA_COOKIE_<ROLE>` (no refresh; `ACCESS_TOKEN` is accepted as the L&D bearer token). See `.env.example`.

### Run results

| Run | Level | Code version | Credentials and switches | Passed | Failed | Skipped | Notes |
|-----|-------|--------------|--------------------------|--------|--------|---------|-------|
| 1 — 2026-11-30 | API | not recorded | None | 2 | 0 | 90 | API-03, API-24 returned 401 |
| 2 — 2026-11-30 | API | not recorded | L&D token | 30 | 3 | 59 | API-11 ×2, API-13 failed — test errors, not app bugs (N6, N7). Tests fixed |
| 3 — 2026-11-30 | API | not recorded | L&D token | 34 | 0 | 59 | All read-only tests pass. Skipped: write tests, Super Admin and Employee, seed S, 3 `fixme` |
| 4 — 2026-11-30 | API | not recorded | L&D token, `API_WRITE=1` (write specs only) | 42 | 5 | 6 | API-27 (DEF-1), API-40 (DEF-2). API-34, 35 failed only because their setup sent no logo (DEF-1); API-58 because the firewall blocks `<script>` in search. Tests fixed: a valid logo is sent by default, API-58 reads back by ID |
| 5 — 2026-11-30 | API | not recorded | L&D token, `API_WRITE=1` (E3 suite + E5 error tests) | 40 | 2 | 3 | Only DEF-1, DEF-2 fail. Real status codes recorded (§2). Reading back the emoji issuer through E2 found DEF-3 |
| 6 — 2026-11-30 | API | not recorded | Role tokens for L&D, Super Admin, Employee via `/api/auth/authorize` (fresh tokens each run) | 37 | 0 | 69 | First run with Super Admin and Employee: API-02 passes; Employee gets 403 on API-05 and API-25 (A6). No mid-run token refresh needed (~36 s). Skipped: 53 write tests, 11 DB checks (since removed), 4 seed S, 1 `fixme` |
| 7 — 2026-11-30 | DB | not recorded | L&D token, `API_WRITE=1`, `DB_CHECKS=1` (DB-01 only) | 1 | 0 | 0 | DB-01 passes: certification row, both tag links, the custom tag's new row in `tags` (same ID as E5 returned) and in E6; earlier tags unchanged. Left on QA: certification id 40, tag id 47 |
| 8 — 2026-11-30 | API | not recorded | L&D, Super Admin, Employee; read tests only (`API_WRITE`, `SEED_S` forced off). First run of the reworked `auth/` code (one `ROLES` list) | 37 | 0 | 56 | Same as run 6: API-02 (Super Admin) passes; Employee gets 403 on API-05, API-25; no session gets 401 (API-03, 24). No token refresh needed (~37 s). API-20: 650 ms. API-68: 0 of 15 certifications inactive. API-71: a one-character search still returns all 15. Skipped: 51 write tests, 4 seed S, 1 `fixme`. Run twice with the same result; nothing written to QA |

The Level and Code version columns were added on 2026-12-04; runs 1 – 8 predate them, so their code version is *not recorded*.

**Records left on QA by runs 4 – 7** (no delete endpoint): 13 issuers (ids 6 – 18), 12 certifications (ids 29 – 40), 4 tags (ids 44 – 47), all named `API Test …`.

Runs 2 – 5 used `ACCESS_TOKEN`, from run 6 `VYAGUTA_TOKEN_LD`; both are assumed to belong to an L&D user. If one is a Super Admin, the read results still hold but say nothing about L&D-specific access.

---

## 8. Database checks

Tests that check what the API stored, by reading the QA database. Read-only: queries go through `select()` in `utils/db/db.ts` (see "Database Rules" in `CLAUDE.md`). Tables and columns: `VGU-13148-certifications-db-schema.md`. They live in `tests/db-test/` and run with `pnpm test:db` (Playwright project `db`), only with `API_WRITE=1` and `DB_CHECKS=1`, from a machine on the QA network.

| ID | Category | Source | Session | Steps | Expected (database and API) | Waiting on |
|----|----------|--------|---------|-------|-----------------------------|------------|
| DB-01 | Data integrity | AC (VGU-13151 Tag(s): existing or custom) | `<SESSION_LD>` | 1. Read every row of `tags` and keep it as the baseline. 2. E5 with an existing tag and a new custom tag `API Test Tag <timestamp>`, `validityDuration: 36`. 3. Read the stored data | **`certifications`:** one row with the sent name, `issuer_id`, `validity_duration` 36, `is_active` 1, `created_by` set. **`certification_tags`:** exactly two links, to the existing tag's ID and to the custom tag. **`tags`:** the custom tag is one new row (not in the baseline) with the ID E5 returned; the existing tag still has one row; every baseline row is unchanged. **E6** lists the custom tag with that ID | — |
