---
paths:
  - "auth/**"
  - "tests/api-test/**"
  - "tests/db-test/**"
  - "tests/ui-test/**"
  - "pages/**"
  - "utils/**"
  - "playwright.config.ts"
  - ".env.example"
---

# Names in code

Before you add a new kind of name (switch, env setting, helper pattern), add it to this table first.

| What | Rule | Example |
|------|------|---------|
| Test title (API / DB) | Starts with its API-pack ID, then what it proves | `'API-29 empty name is rejected'` |
| Test title (UI) | Starts with its test-case reference, then what it proves | `'VGU-13152 TC 1.6 closing the modal creates no issuer'` |
| `describe` block (API / DB) | Starts with the endpoint ID | `'E3 create issuer'` |
| `describe` block (UI) | Names the page or modal | `'Add New Issuer modal'` |
| Variant of one test | Same ID + lower-case letter; a loop over inputs gives each input its own letter | `API-10b`, `API-30a` – `API-30c` |
| Helper that sends a request | Verb + entity | `listIssuers`, `createCertification`, `countIssuersNamed` |
| Helper that reads a response | `…Of` | `createdIssuerOf(res)` |
| Check that fails the test | `expect…`. A rejection check takes the expected status: the number once a run confirmed it, `ASSUMED_4XX` while the pack only assumes it | `expectIssuerRejected(…, { …, status: 400 })`, `expectCertificationShape` |
| Page object members (UI) | Class `<Page>Page` (or a component such as `Header`), file `<page>-page.ts`. Fixed locator: a noun field named for what the user sees, assigned in the constructor (`title`, `searchBox`, `applyFilterButton`). Locator that needs a value: a noun method (`cardButton(label)`, `certificationCell(name)`). Action: a verb (`clickCard`, `search`, `goBack`, `openCertification`). Read: `get…` (`getCardCounts`, `getColumnValues`). Shared component: field `header` | `this.header = new Header(page)` |
| Records created on QA | Start with the prefix — `API Test` (`TEST_NAME_PREFIX`), `UI Test` for UI (`UI_TEST_NAME_PREFIX`, planned) — passed to `uniqueName()`, which throws on any other prefix (`utils/api/test-data.ts`). Names built by hand (API-37, API-38, API-58) bypass it, so review checks those | `uniqueName('API Test Issuer')` → `API Test Issuer 20261130101500-4821` |
| Env settings | `VYAGUTA_*` for the app and auth, `DB_*` for the database. Two exceptions: `ACCESS_TOKEN`, an old name still read as a fallback for `VYAGUTA_AUTH_LD` (`auth/auth.ts`), and `VYAGUTA_DB_ENV`, the environment guard the Database Rules require (`utils/db/db.ts`). Don't add new names like them | `VYAGUTA_TOKEN_LD`, `DB_HOST` |
| On/off switches | UPPER_SNAKE, on only when `=1` | `API_WRITE=1`, `SEED_S=1`, `SEED_H=1`, `DB_CHECKS=1`, `UI_WRITE=1` (planned). `SEED_S` = seed dataset S of VGU-13149, `SEED_H` = seed dataset H of VGU-13150 (needs its D3 answered first) |
| Role clients | The code names in `ROLES` (`auth/auth.ts`: today `ld`, `sa`, `emp`) plus `anon`. New role = one line in `ROLES` | `async ({ ld, emp }) => …` |
| UI fixtures | `page` starts signed in as L&D (`storageState` of the `ui` project); `test.use({ storageState: stateFile('emp') })` per describe picks another role, `LOGGED_OUT` a signed-out browser. State comes from `.auth/<role>.state.json` written by `tests/ui-test/auth.setup.ts`. One fixture per page object, named like the class in camelCase (`certificationDetailPage`, `header`). The same `test` carries the API role clients (`ld`, `sa`, `emp`, `anon`) for expected values | `async ({ page, certificationDetailPage, ld }) => …` |
| Other fixtures | Any other client or page (a client without the 401 retry, a `tampered` token client, a `reader` client for UI read-back) is added to this table before a test uses it. None exists yet | — |
