---
paths:
  - "tests/ui-test/**"
  - "pages/**"
  - "utils/ui/**"
---

# UI Tests

How to write UI tests (Playwright) that fail only when something is actually wrong, and say clearly what that is. Written for **any project**: everything about one project — its environment, sign-in, write switches, ID scheme, where expected values come from — lives in that project's `CLAUDE.md` § **Test Environment**.

Each rule has a reason and a ❌ / ✅ example. ✅ examples are *sketches* with neutral names (`thingsPage`, `addThingModal`); notes marked *(this repo)* are about this project — delete them when copying these rules elsewhere. ❌ examples are made up to show the mistake.

> **This repo:** one UI spec exists (`tests/ui-test/people/learning-and-development/certification-detail.read.spec.ts`, VGU-13150); the layout below is followed. Every button and field name must be confirmed in the real page before use (rule 6). API test rules: `.claude/rules/api-tests.md`. The whole process: `workflows/test-automation-workflow.md`.

## Before the first test: the Test Environment section

If `CLAUDE.md` has no **Test Environment** section, ask the user these and write the answers there before writing any test:

1. Which environment do tests run against, and is it shared with other people?
2. Can records a test creates be removed? Is cleanup allowed?
3. Can tests run in parallel, and can write tests be repeated?
4. How does each role sign in (form, SSO, Google …), and can a signed-in browser state be saved and reused?
5. Where do expected values come from (test cases, test-data matrix, API), and which ID goes in each test title?
6. The write switch, the test-record name prefix, whether the API can be used to read records back, and whether console errors fail a test (rule 20).

Until it's answered, assume the worst: the environment is shared, nothing can be cleaned up, writes are off, one worker.

## Layout

| Where | What |
|-------|------|
| `tests/ui-test/<main-header>/<sub-header>/*.spec.ts` | Tests only. `<feature>.<action>.spec.ts`: `things.read.spec.ts`, `things.create.spec.ts` |
| `pages/<main-header>/<sub-header>/` | Page objects, one class per page or modal, in the folder of the header it belongs to: `things-page.ts`, `add-thing-modal.ts`. A shared component (`header.ts`) stays at the top of `pages/`. All locators live here, in the shape of rule 7 |
| `pages/index.ts` | Re-exports every page object, so the fixtures import them from one place (`import { ThingsPage } from '../../../pages'`) |
| `tests/ui-test/auth.setup.ts` | The sign-in setup (rule 10): runs once per role in its own project, checks the session is signed in and saves `storageState`. Not a test of the app |
| `tests/ui-test/support/fixtures.ts` | The `test` every spec imports: a `page` that starts signed in through the project's `storageState` (default the main role; `test.use({ storageState: stateFile(role) })` per describe, `LOGGED_OUT` for a signed-out browser), **one fixture per page object** built on that `page` (`thingsPage: async ({ page }, use) => { await use(new ThingsPage(page)); }`), and API clients for expected data and read-back (rules 3, 13) |
| `auth/` | Sign-in, shared with API and DB tests. Never UI-only code |
| `playwright.config.ts` | A setup project for `auth.setup.ts` and a `ui` project (`testDir: './tests/ui-test'`) that lists it in `dependencies`, so every UI run signs in first |

New names (the project, the write switch, the record prefix) go into the project's code-names list **before** the first UI test uses them *(this repo: `.claude/rules/code-names.md`)*.

## Quick reference

| # | Area | Rule |
| --- | --- | --- |
| 1 | Assertions | Every assertion must be able to fail |
| 2 | Assertions | Assert exact values — and where the AC gives none, say so instead of inventing one |
| 3 | Assertions | Expected values come from the test case or API, not the page |
| 4 | Waiting | No fixed sleeps |
| 5 | Waiting | Use auto-retrying assertions; absence needs a "loaded" check first |
| 6 | Selectors | Stable selectors only, confirmed in the real DOM |
| 7 | Structure | Selectors and actions live in page objects, in one fixed shape |
| 8 | Structure | Use the project's fixtures and imports |
| 9 | Isolation | Every test runs on its own, in any order, on shared data; writes off by default |
| 10 | Isolation | Sign in through saved state, never through the sign-in page in each test |
| 11 | Data | No hardcoded credentials, URLs or magic values |
| 12 | Scope | One behaviour per test, titled with its test-case ID |
| 13 | Scope | Check the result, not just the UI message |
| 14 | Bugs | Never make a test green to hide an app bug |
| 15 | Proof | A test isn't done until you've seen it fail |
| 16 | Access | A hidden button isn't access control: check the direct URL too |
| 17 | Uploads | Click and drag-and-drop are separate tests, with exact-size files |
| 18 | Forms | Network failure and in-flight state are simulated, never caused on a real server |
| 19 | Bugs | No tricks that turn red into green |
| 20 | Assertions | A page that threw an error didn't pass |

---

## Assertions

### 1. Every assertion must be able to fail

Ask of every line: *if the feature broke, would this go red?* URLs, arrays, non-empty strings and objects are always truthy.

```ts
// ❌ Never fails: a URL is never empty, an array is always truthy
expect(page.url()).toBeTruthy();
expect(await options.allTextContents()).toBeTruthy();

// ✅ (sketch) Expected count from the API, not a fixed number (rule 9)
await expect(page).toHaveURL(/\/things$/);
await expect(thingsPage.filterOptions).toContainText([newThingName]);
await expect(thingsPage.rows).toHaveCount((await allThings(reader)).length);
```

### 2. Assert exact values — and where the AC gives none, say so

`toBeVisible()` on an error passes for *any* error. Assert the exact text when the AC gives it. When it doesn't, don't invent text or attributes: assert what *is* defined, and mark the rest "blocked by Gn" (the gap ID from the test cases).

```ts
// ❌ Passes for any error, or for an error on the wrong field
await expect(page.getByRole('alert')).toBeVisible();

// ❌ Invented wording — the AC doesn't give it
await expect(modal.nameError).toHaveText('Name is required');

// ✅ (sketch) An error shows at the name field, the modal stays open, and no create was sent.
//    Exact wording blocked by Gn — add toHaveText once it's answered.
const posts: string[] = [];
page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/things')) posts.push(r.url()); });
await modal.submit();
await expect(modal.nameError).toBeVisible();   // locator scoped to the name field, confirmed in the DOM
await expect(modal.dialog).toBeVisible();
expect(posts, 'no create request for an empty name').toEqual([]);
```

If whether validation runs in the browser is itself open and the server rejects it instead, the last line goes red: record that, don't loosen it. *(This repo: VGU-13152 G5 wording, G6 validation timing.)*

### 3. Expected values come from the test case or API, not the page

If the expected result is read from the screen, wrong data on the screen still passes.

```ts
// ❌ Filters what the page shows and compares it with what the page shows
const shown = await page.getByRole('row').allTextContents();
expect(shown.filter((r) => r.includes('Acme'))).toEqual(shown);

// ✅ (sketch) Expected values from the API — a different source from the page under test
const expected = (await allThings(reader, { ownerId: ACME_ID })).map((t) => t.name).sort();
await expect.poll(async () => (await thingsPage.nameCells.allInnerTexts()).sort()).toEqual(expected);  // AC defines no order
```

Two traps when comparing with the API:
- **Order:** `toHaveText([...])` checks order. Only assert an order the AC defines; otherwise compare sorted lists (read the cells, sort both) or check membership.
- **Pagination:** compare with what the page is meant to show. If the AC says nothing about pagination, the full list is the expectation — and a page that shows only the first 20 is a finding, not a reason to slice the expected list.

---

## Waiting

### 4. No fixed sleeps

Sleeps make tests slow, and still fail on a slow day.

```ts
// ❌
await page.waitForTimeout(3000);

// ✅ Wait for the state you need
await expect(modal.dialog).toBeHidden();
```

### 5. Use auto-retrying assertions; absence needs a "loaded" check first

`isVisible()`, `textContent()` and `count()` check once and don't wait. `expect(locator)` retries until the timeout.

```ts
// ❌ Checks once; only "works" because of a sleep before it
expect(await modal.dialog.isVisible()).toBe(false);

// ✅
await expect(modal.dialog).toBeHidden();
```

For values that aren't on the page (API, DB), use `expect.poll`.

**Absence checks need a "loaded" check first.** `toBeHidden()` and `toHaveCount(0)` pass at once on a page that hasn't rendered — or on an error page. First wait for something that proves the right page loaded (a heading, the table, a control that's always there), then check what should be missing (rule 16).

---

## Selectors

### 6. Stable selectors only, confirmed in the real DOM

Priority: **test id → role + accessible name → label / placeholder → text**. Avoid CSS classes, DOM structure, `nth()` and XPath. Check the real page first (Playwright codegen, or the browser's accessibility tree). If key controls have no test id and no accessible name, ask the developers to add one rather than relying on CSS.

```ts
// ❌ Breaks on restyle; a guessed class name may match nothing — or several buttons
page.locator('.btn-primary');
page.locator('.modal-content input').nth(0);

// ✅ (sketch — names from the test case; confirm in the DOM)
page.getByRole('button', { name: 'Add Thing' });
page.getByRole('dialog').getByLabel('Name');
```

A locator nobody has seen in the real page counts as **unconfirmed** — a must-fix in review.

---

## Structure

### 7. Selectors and actions live in page objects, in one fixed shape

The test describes behaviour; page objects know the selectors. Reuse existing methods, and follow their pattern when you add one. Review page objects too: a clean test can sit on a page object with a bad selector.

**The shape of a page object** (one class per page or modal, file `things-page.ts`, class `ThingsPage`):

| Part | How |
|------|-----|
| Constructor | Takes `page`, keeps it as `this.page`, and assigns **every fixed locator** to a field named for what the user sees (`this.title`, `this.sortDropdown`, `this.cartBadge`). Fields are typed `Locator`. Never class-field initializers or getters that read `this.page` before the constructor has set it |
| Locator that depends on a value | A method that returns a `Locator`: `addToCartButton(slug)`, `rowOf(name)` |
| Shared part of the screen (sub header, header, a table used on several pages) | Its own class, composed in the constructor: `this.header = new Header(page)` |
| Action | An `async` method named for what the user does, one user action per method: `addToCart(slug)`, `sortBy(value)`, `goToCart()`, `goto()` |
| Read | An `async` method named `get…` that returns plain data for the test to compare: `getProductNames()`, `getCardCounts()` |
| Never | Assertions (they stay in the test), waiting for time, selectors in the spec, or a second way to do the same action |

```ts
// ❌ Raw selectors in the test
await page.getByRole('button', { name: 'Add Thing' }).click();
await page.getByLabel('Name').fill(name);

// ✅ (sketch)
await thingsPage.openAddThing();
await addThingModal.fillName(name);
await addThingModal.submit();
```

```ts
// ✅ (sketch) The shape of the page object behind those calls
export class ThingsPage {
  readonly page: Page;
  readonly header: Header;            // shared component
  readonly title: Locator;
  readonly sortDropdown: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.title = page.getByRole('heading', { level: 1 });
    this.sortDropdown = page.getByLabel('Sort by');
    this.rows = page.getByRole('row');
  }

  addToCartButton(slug: string) {   // locator that depends on a value
    return this.page.getByTestId(`add-to-cart-${slug}`);
  }
  async addToCart(slug: string) {   // action
    await this.addToCartButton(slug).click();
  }
  async getNames() {                // read: plain data, compared in the test
    return this.rows.getByRole('link').allTextContents();
  }
}
```

The locator priority of rule 6 still applies inside the class: a test id (`data-test`, `getByTestId`), then role and name, then label, then text — not CSS classes or `nth()` where a better one exists. *(This repo: the app has no test ids, so locators are by role and name, and `pages/` follows this shape.)*

### 8. Use the project's fixtures and imports

```ts
// ❌ Skips the signed-in pages, page objects, API clients and base URL
import { test, expect } from '@playwright/test';

// ✅ (sketch) A signed-in page and page object for the UI, plus an API client for read-back
import { test, expect } from '../../support/fixtures';
test('TC 3.5 …', async ({ adminPage, addThingModal, reader }) => { … });
```

---

## Isolation

### 9. Every test runs on its own, in any order, on shared data

No test depends on another test's state. Each test sets up what it needs; `beforeEach` only does shared setup.

- Never assert fixed counts of real data ("15 things"). Check properties, or compare with the API (rule 3).
- Create what you need with a unique name (`uniqueName('UI Test Thing')`).
- If data a test needs isn't there, `test.skip` with the reason — never pass silently.
- **Write tests are off by default.** Tests that save a record skip unless the write switch is on (put the skip on their `describe` block, not the whole spec — rule 18's faked tests in the same spec save nothing and must still run), every name starts with the project's test prefix, and the run lists what it created. Cleanup only as the project allows (Test Environment; the API rules, rule 12, say how).

### 10. Sign in through saved state, never through the sign-in page in each test

Signing in through the UI in every test is slow and flaky, and third-party sign-in (Google, Microsoft, SSO with 2FA) can't be automated reliably — and a test must never type a real password. Sign in **once per role**, in a **setup project** that the UI project depends on, and reuse the saved browser state. A plain form: the setup test fills it with the test account's credentials from `.env`, checks the page after sign-in, then saves the state. Third-party sign-in: sign in by hand once, or build the session from a token the project already has.

```ts
// ❌ Signs in through the UI in every test
await page.goto('/login');
await page.getByRole('button', { name: 'Sign in with Google' }).click();

// ✅ (sketch) auth.setup.ts: sign in once per role, check, save
setup(`authenticate as ${role}`, async ({ page, loginPage }) => {
  await loginPage.goto();
  await loginPage.login(USER[role], PASSWORD[role]);          // from .env, never in the repo
  await expect(page).toHaveURL(/\/home/);                      // proves the sign-in worked
  await page.context().storageState({ path: `.auth/${role}.state.json` });
});

// ✅ (sketch) playwright.config.ts: the UI project starts every test from the saved state
{ name: 'ui', dependencies: ['setup'], use: { storageState: '.auth/admin.state.json' } }

// ✅ (sketch) a describe block that needs another role, or a signed-out browser
test.use({ storageState: '.auth/viewer.state.json' });
test.use({ storageState: { cookies: [], origins: [] } });   // tests about the sign-in itself
```

The setup test checks the sign-in worked, so a bad sign-in fails there instead of breaking every test later. A role with no saved state skips its tests with the reason, instead of failing on a missing file. *(This repo: sign-in is Google, so `auth.setup.ts` builds the session cookies from the role token, checks the profile link, and saves `.auth/<role>.state.json` each run — see Test Environment.)*

---

## Data

### 11. No hardcoded credentials, URLs or magic values

- Credentials: never in tests. Saved state lives in a gitignored folder; settings in `.env`.
- URLs: `baseURL` from `playwright.config.ts`. Tests use relative paths. Never point it at production.
- Names, sizes, counts: named constants, or rows from the test-data matrix.
- Upload files: generated in code, never from someone's disk.

```ts
// ❌
await page.goto('https://qa.example.com/app/things');
await addThingModal.upload('C:/Users/me/Desktop/logo.png');

// ✅ (sketch)
await page.goto(THINGS_PATH);
await addThingModal.upload(file('logo.png', 'image/png', PNG_1X1));
```

---

## Scope

### 12. One behaviour per test, titled with its test-case ID

Title: `<test-case ID> <what it proves>` (the ID scheme is in Test Environment). If one assertion fails, you should know what broke without opening the test.

```ts
// ❌
test('modal test 3', …);

// ✅ (this repo's scheme)
test('VGU-13152 TC 1.6 closing the modal creates no issuer', …);
```

Don't repeat in the UI what an API test already proves (validation rules, status codes). The UI test proves what only the UI can: what the user sees, which controls are shown, what the form does.

### 13. Check the result, not just the UI message

A success toast doesn't prove anything was saved. For every create, read the record back — through the API, where one exists.

```ts
// ❌ Only the toast
await expect(page.getByRole('status')).toBeVisible();

// ✅ (sketch) Modal closes, and the record exists with exactly that name
await expect(addThingModal.dialog).toBeHidden();
await expect.poll(() => countThingsNamed(reader, name), { message: 'saved with the exact name' }).toBe(1);
```

*(This repo, DEF-3: the create response showed the full name while the stored name was cut off. Only reading back found it.)*

---

## Bugs

### 14. Never make a test green to hide an app bug

If the test matches the test case and the app is wrong:

- Keep the correct assertion. No extra reloads, retries or waits to get around it.
- Let the test go red, with the defect ID in a comment. When the bug is fixed, the test goes green with no change.

```ts
// ✅ (sketch) The test case says the logo is optional
// DEF-n: the app rejects a thing without a logo. Stays red until fixed.
await addThingModal.fillName(name);
await addThingModal.submit();
await expect(addThingModal.dialog).toBeHidden();
await expect.poll(() => countThingsNamed(reader, name), { message: 'saved without a logo' }).toBe(1);   // rule 13
```

Why not `test.fail()`: it passes on *any* failure — a wrong locator or an expired sign-in would look like the known bug. The only exception is a CI that needs a green suite, where each `test.fail()` is paired with a test proving its setup works, decided for API and UI tests together *(this repo: `workflows/test-automation-workflow.md` step 5)*.

---

## Proof

### 15. A test isn't done until you've seen it fail

| Check | How |
| --- | --- |
| Passes | Run the one test, headed, against the test environment |
| **Can fail** | First choice: change the **input** or a precondition so the app's correct answer is different (wrong role, missing data, a valid value for a "rejected" test) — it must go red **at its assertion**, with a clear message. Changing only the expected value proves the line runs, not that it catches a bug. Write tests: once, in an approved write run |
| Not flaky | Read-only tests: `--repeat-each=5`. Write tests only where repeats are allowed. *(This repo: debugging uses other counts — 3 to reproduce a failure, 10 to chase a flaky test, workflow step 5)* |
| Independent | Whole suite with the other tests, using the project's worker setting |
| Evidence | `--trace on` for any failure |

---

## Patterns for common test cases

These say *how* to write the cases that every feature's test cases must cover (this repo: `CLAUDE.md` rules 1, 4 and 5).

### 16. A hidden button isn't access control

For a refused role, check the button is absent **and** that opening the page by direct URL is refused. The API refusal is tested in the API tests, not here.

```ts
// ❌ Passes before the page has even loaded (rule 5)
await expect(thingsPage.addButton).toHaveCount(0);

// ✅ (sketch) A page where the button *would* be has loaded, then the button is absent
await expect(thingsPage.heading).toBeVisible();
await expect(thingsPage.addButton).toHaveCount(0);

// ✅ (sketch) Direct URL, refused state defined by the AC: assert that state itself, not just "no table"
await employeePage.goto(THINGS_PATH);
await expect(employeePage).toHaveURL(REFUSED_URL);   // REFUSED_URL from the AC, never a guess

// ✅ (sketch) Refused state not defined yet: don't invent one. Log a gap, record what the app
//    shows (URL + screenshot) when you check by hand, and park the test until the gap is answered (rule 19)
test.fixme('TC n.n direct URL is refused (blocked by Gn: refused state undefined)', async () => {});
```

Roles the AC doesn't mention stay unconfirmed until it does.

### 17. Click and drag-and-drop are separate tests, with exact-size files

Each upload path is tested on its own, with generated files so sizes are exact.

```ts
// ❌ Not the click path: setInputFiles on the input skips the button and the file chooser
await addThingModal.fileInput.setInputFiles(logo);

// ✅ (sketch) Click: click what the user clicks, then answer the file chooser
const chooser = page.waitForEvent('filechooser');
await addThingModal.uploadArea.click();
await (await chooser).setFiles(file('logo.png', 'image/png', PNG_1X1));
await expect(addThingModal.preview).toBeVisible();

// (separate tests) Boundary: same steps with exactly the limit (accepted) and limit + 1 byte (rejected).
//    MAX_BYTES comes from the AC or the test-data matrix, never a guess.
const AT_LIMIT = file('max.png', 'image/png', pngOfSize(MAX_BYTES));
const OVER_LIMIT = file('over.png', 'image/png', pngOfSize(MAX_BYTES + 1));
```

Drag-and-drop: dispatch `dragenter`, `dragover` and `drop` with a `DataTransfer` on the drop area (in the page object). A synthetic drop proves the drop handler, not the browser's own drag — say so in the test name or a comment. *Which* upload cases to cover (formats, renamed file, several files, replace before submit) is set by the project's scenario rules (this repo: `CLAUDE.md` rule 5); this rule only says how to automate them.

### 18. Network failure and in-flight state are simulated, never caused on a real server

Fake these with `page.route` on the one request, in the test — never by changing the environment.

```ts
// ✅ (sketch) Network failure: the modal stays open and keeps what was typed
await page.route('**/api/things', (r) => r.request().method() === 'POST' ? r.abort() : r.continue());
await addThingModal.fillName(name);
await addThingModal.submit();
await expect(addThingModal.dialog).toBeVisible();
await expect(addThingModal.nameInput).toHaveValue(name);

// (separate test) In flight: hold the POST, check the button, then abort it so nothing reaches the server
let release!: () => void;
const released = new Promise<void>((resolve) => (release = resolve));
await page.route('**/api/things', async (r) => {
  if (r.request().method() !== 'POST') return r.continue();
  await released;
  await r.abort();
});
await addThingModal.fillName(name);
await addThingModal.submit();
await expect(addThingModal.submitButton).toBeDisabled();
release();
```

A POST that is aborted (or answered with `route.fulfill`) never reaches the server, so these tests create nothing and need no write switch: keep them in their own `describe` block, outside the write-switched one (rule 9). Never `route.continue()` a create in these tests. Take the endpoint path from the API test pack, not from a guess.

---

## Tricks and page errors

### 19. No tricks that turn red into green

Each of these makes a failing test pass without fixing anything. Don't use them; in review, each is a must-fix.

| Trick | Why it hides failures |
| --- | --- |
| `click({ force: true })` | Clicks a control the user can't: hidden, covered or disabled |
| `waitForLoadState('networkidle')` | Waits for "quiet", not for the state you need; flaky, and hides slow or missing calls |
| `retries` > 0 | A test that fails then passes is reported as passed |
| `expect.soft` for the check the test is about | The test carries on and can end without the failure being noticed |
| A `{ timeout }` above the default for that wait (the `expect` / poll default for an `expect`, the test default for a test) with no comment saying why, or a raised global timeout | Hides a slow or stuck page instead of reporting it |
| `page.reload()` or a second click "to make it work" | Hides a real bug the user would hit |
| `try { … } catch {}` around an action or assertion | Swallows the failure |
| `test.fail()` on a known defect | Passes on any failure, including a wrong locator or expired sign-in (rule 14; the one CI exception is there) |
| `test.fixme()` on a known defect | The test doesn't run, so the defect is never re-checked. `fixme` is only for a test that can't run yet, and its title says why: a gap or data-question ID (`Gn`, `Dn`), or a precondition that can't be produced yet |

### 20. A page that threw an error didn't pass

An uncaught error in the page can break the feature while the checked element still shows. The fixture fails the test on any uncaught page error; console errors are recorded on the test, and fail it only where the project's Test Environment says so.

```ts
// ✅ (sketch, in the fixture)
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
await use(page);
expect(errors, 'uncaught errors in the page').toEqual([]);
```

---

## Before you commit

- [ ] Every assertion can fail, and I've seen it fail at the assertion — by changing the input or a precondition
- [ ] Exact values where the AC gives them; open wording marked "blocked by Gn", not invented
- [ ] Expected values from the test case, matrix or API — never from the page under test; order only where the AC defines it
- [ ] No sleeps, no one-shot `isVisible()` / `textContent()` in assertions; absence checked after a "loaded" check
- [ ] Only stable selectors, all confirmed in the real DOM, all in page objects
- [ ] Page objects in the rule-7 shape: locators assigned in the constructor, shared parts composed, actions as verbs, reads as `get…`, no assertions inside
- [ ] `test` from `../../support/fixtures`; saved sign-in state, no sign-in page in tests
- [ ] Runs alone and in the whole suite; read-only tests repeated
- [ ] No credentials, absolute URLs, personal file paths or fixed counts of shared data
- [ ] Title starts with the test-case ID
- [ ] Creates read back through the API
- [ ] Refused roles: button absent after load, and direct URL refused
- [ ] Uploads: click via the file chooser and drag-and-drop separately, exact-size files
- [ ] Network failure and in-flight state faked with `page.route`; no create continued to the server
- [ ] Writes behind the switch, named with the test prefix, reported
- [ ] Known defects stay red with the defect ID, assertion unchanged
- [ ] None of the tricks in rule 19; `fixme` only with its reason in the title; uncaught page errors fail the test
- [ ] No `.only`, unexplained `skip`, debug logs or leftover code
