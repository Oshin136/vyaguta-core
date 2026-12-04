---
paths:
  - "tests/api-test/**"
  - "utils/api/**"
  - "tests/db-test/**"
  - "utils/db/**"
---

# API Tests

How to write API tests (Playwright `request`) that fail only when something is actually wrong, and say clearly what that is. Written for **any project**: everything about one project — its environment, sign-in, write switches, ID scheme, where expected values come from, its quirks — lives in that project's `CLAUDE.md` § **Test Environment**. The rules also apply to DB tests.

Each rule has a reason and a ❌ / ✅ example. ✅ examples marked *(sketch)* use neutral names (`createThing`, `listThings`); examples marked *(this repo, API-nn)* are real tests in this repo — when copying these rules to another project, delete those lines. ❌ examples are made up to show the mistake.

This repo: names in code `.claude/rules/code-names.md`, DB test layout `.claude/rules/db-tests.md`, the whole process `workflows/test-automation-workflow.md`, UI tests `.claude/rules/ui-tests.md`.

## Before the first test: the Test Environment section

If `CLAUDE.md` has no **Test Environment** section, ask the user these and write the answers there before writing any test:

1. Which environment do tests run against, and is it shared with other people?
2. Can test records be removed (delete endpoint, DB reset, throwaway environment)? Is cleanup allowed?
3. Can tests run in parallel, and can write tests be repeated?
4. How does each role sign in, and how do tests get and renew tokens?
5. Where do expected values come from (API test pack, test cases, spec), and which ID goes in each test title?
6. The write switch, the test-record name prefix, the default timeouts (per test and per `expect`), and known environment quirks (firewall, gateway, rate limits, seed data).

Until it's answered, assume the worst: the environment is shared, nothing can be cleaned up, writes are off, one worker.

## Layout and code conventions

| Where | What | Name |
|-------|------|------|
| `tests/api-test/<main-header>/<sub-header>/*.spec.ts` | Tests only | `<feature>.<action>.spec.ts` — `orders.read`, `orders.create`, `orders.update`. `.read` never writes; every other action is a write spec behind the write switch (rule 12) |
| `utils/api/` | Shared code. Never contains a test | The files below |
| `auth/` (repo root) | Sign-in, roles, tokens — shared with DB and UI tests | — |

**Files in `utils/api/`** — keep the number small. A new file needs a job none of these covers. This table is the only description of them. *(This repo: DB tests have their own `utils/db/` and import the API helpers from `utils/api/` — see `db-tests.md`.)*

| File | Holds |
|------|-------|
| `api.ts` | Everything for talking to the API: paths (`EP`) and types, the `test` with one client per role plus `anon` (no session), the switches, one function per endpoint call (list, create, read-back), and the list of records a run created |
| `assertions.ts` | Checks on responses (status, shape, values) and the one-line "this must be rejected" checks |
| `test-data.ts` | Unique names and generated upload files |

**Rules**
- **Keep spec files simple.** A test reads like its row in the test pack: build the input, send it, check the one or two things this test is about.
  - Used by more than one test or file → `utils/api/`.
  - A helper in a spec that is more than a few lines, or like one in another spec → `utils/api/`.
  - The same send-then-check steps in several tests become one helper (`expectThingRejected`).
  - The `expect` lines that say what *this* test verifies stay in the test.
- **Imports name the file they come from** (`../../../../utils/api/assertions`). No barrel file in `tests/api-test/` (UI tests have one, `pages/index.ts`, for the page objects).
- A `utils/api/` file past what one person can scan (about 400 lines) → split it by job and update the table.

## Quick reference

| # | Area | Rule |
| --- | --- | --- |
| 1 | Assertions | Every assertion must be able to fail |
| 2 | Assertions | Assert the exact status and values, not "some 4xx" or "something came back" |
| 3 | Assertions | Expected values come from the test pack or spec, not from the response |
| 4 | Assertions | Read the body, not only the status |
| 5 | Side effects | A write isn't proven until the record is read back |
| 6 | Side effects | A rejection isn't proven until nothing was created |
| 7 | Contract | Check the shape strictly where a changed response matters |
| 8 | Access | Every role check covers the status **and** that no data leaked |
| 9 | Structure | Requests and paths live in `utils/api/api.ts`, checks in `utils/api/assertions.ts` |
| 10 | Structure | Import `test` / `expect` from `../../../../utils/api/api`; ask for role clients, never handle tokens |
| 11 | Isolation | Every test runs on its own, in any order, on any data |
| 12 | Writes | Writes are switched off by default, recognisable, reported — cleaned up only where the project allows |
| 13 | Waiting | No fixed sleeps |
| 14 | Scope | One behaviour per test, titled with its ID and what it proves |
| 15 | Evidence | Record what the environment actually returned |
| 16 | Bugs | Never make a test green to hide an app bug |
| 17 | Proof | A test isn't done until you've seen it fail |
| 18 | Access | A role allowed on an endpoint isn't allowed on *every record*: test other users' records |
| 19 | Access | No session, a bad token and the wrong role are different failures: 401 ≠ 403 |
| 20 | Bugs | No tricks that turn red into green |

---

## Assertions

### 1. Every assertion must be able to fail

Ask of every line: *if the API broke, would this go red?* A non-empty string, an array and an object are always truthy.

```ts
// ❌ Never fails: any URL string passes, and so does an empty array
expect(data.logoUrl).toBeTruthy();
expect(data.tags).toBeTruthy();

// ✅ (this repo, API-28) The URL must actually serve an image
const img = await sa.get(data.logoUrl!);
expect(img.status()).toBe(200);
expect(img.headers()['content-type']).toMatch(/^image\//);
```

`toBeTruthy()` is fine for one thing only: a value that is `undefined` when missing, such as the result of `find()`.

### 2. Assert the exact status and values

"Any 4xx" passes for the wrong rejection: a 401 from an expired token looks the same as a 400 for a bad name.

```ts
// ❌ Passes whether the name was rejected, the session expired or the route vanished
expect(res.status()).toBeGreaterThanOrEqual(400);

// ✅ (sketch) Status confirmed in a recorded run; error body keys from the test pack
expect(res.status(), 'empty name is a validation error').toBe(400);
expect(Object.keys(await res.json()).sort()).toEqual(ERROR_BODY_KEYS);   // this repo: details, message, status, timestamp (VGU-13148 A5)
```

While a status is still only *assumed* (the test pack says so), a range is acceptable — with the real status recorded (rule 15) so the next run can pin it. Helpers that check rejections take the expected status as soon as it's known; a helper that only accepts "any 4xx" breaks this rule for every test that uses it.

### 3. Expected values come from the test pack or spec, not the response

If the expected value is read from the response under test, wrong data still passes.

```ts
// ❌ Compares the response with itself: only checks "no extras"
const { data } = await listThings(client, { q: term });
expect(data.filter((t) => matchesSearch(t, term))).toEqual(data);

// ✅ (this repo, API-10 / API-11) Two independent sources: the full list, filtered by the rule the AC states
const all = await allCertifications(ld);
const found = await allCertifications(ld, { q: term });
expect(ids(found)).toEqual(ids(all.filter((c) => matchesSearch(c, term))));   // no extras AND nothing missing
```

Values sent in a create are the expected values for the read-back: keep them in a variable and compare against that.

### 4. Read the body, not only the status

A status alone can hide what happened. A firewall, gateway or proxy can answer before the app does — often with an HTML page — and that isn't the app's answer.

```ts
// ❌ Counts a gateway block as the app rejecting the input
expect(res.status()).toBe(403);

// ✅ (sketch) Tell the intermediary apart from the app
expect(res.headers()['content-type'], 'answered by the app, not a gateway').toContain('application/json');
expect((await res.json()).message).toBe(EXPECTED_MESSAGE);   // from the test pack; if the AC gives none, don't invent it — mark it "blocked by Gn"
```

When an intermediary blocks a request, the test may only pass if its row in the test pack lists "blocked" as an accepted outcome — and its title says so, and it notes which outcome happened. Otherwise `test.skip(blocked, '<why>')`: a test that returns early on a block passes without checking anything. *(This repo: `blockedAtEdge`; API-12 and API-13 accept a block — see Test Environment.)*

---

## Side effects

### 5. A write isn't proven until the record is read back

The create response may echo the request instead of what was stored. *(This repo, DEF-3: the create returned the full emoji name with 201, while the list showed it cut off at the emoji.)*

```ts
// ❌ Trusts the echo
expect(res.status()).toBe(201);
expect((await res.json()).name).toBe(name);

// ✅ (sketch) Also read back through another endpoint
expect((await res.json()).name).toBe(name);
expect(await countThingsNamed(client, name), 'stored with exactly that name').toBe(1);
```

When even the read-back API can't show it (link tables, unchanged rows), check the database with a named read-only query — only where the project allows DB checks (this repo: `CLAUDE.md` Database Rules).

### 6. A rejection isn't proven until nothing was created

A 400 doesn't prove the record wasn't half-saved. Use an `expect…Rejected` helper that sends, checks the expected status (rule 2) and no 5xx, then counts.

```ts
// ❌ Status only
const res = await createThing(client, '');
expect(res.status()).toBe(400);

// ✅ (this repo, API-29) Exact status from run 5, and the helper checks that no issuer appeared
await expectIssuerRejected(testInfo, 'empty name', { as: ld, name: '', status: 400 });
```

---

## Contract

### 7. Check the shape strictly where a changed response matters

Type checks catch a wrong type; only a strict key check catches a field that disappeared or appeared. Use the strict check on responses other code relies on (a create echo); a looser shape check is enough for lists.

```ts
// ❌ Passes if a field is dropped or renamed
expect(body.data).toBeDefined();

// ✅ (this repo, API-47 / API-48) Fails on missing or extra fields
expectCreatedCertificationBody(await res.json());
```

---

## Access

### 8. Every role check covers the status and that no data leaked

Every feature needs positive and negative access tests. A refusal that still returns the list is a leak.

```ts
// ❌ Status only
expect((await employee.get(EP.things)).status()).toBe(403);

// ✅ (this repo, API-05) 403 recorded in run 6, and the helper checks the body holds no records
await expectListRejected(testInfo, 'employee', emp, EP.certifications, 403, { page: 1, size: 40 });
```

Where the AC doesn't say whether a role should be refused, don't pick an answer: record what the environment returns and log the gap.

For a refused **write**, read back with a client that *can* see the data — otherwise "nothing created" is unproven.

---

## Structure

### 9. Requests and paths live in `utils/api/`

Specs describe behaviour; `utils/api/api.ts` knows paths and request shapes, `utils/api/assertions.ts` knows what "rejected" or "correct shape" means. A path changes in one place (`EP`).

```ts
// ❌ Path and multipart built in the spec
await client.post('/api/things', { multipart: { name, logo } });

// ✅ (sketch)
await createThing(client, name);
```

### 10. Use the project's `test`; ask for role clients

`../../../../utils/api/api` exports a `test` with one client per role plus `anon`. Tokens and renewal happen there. DB tests import the same `test` from the API folder *(this repo: `../../../../utils/api/api`, `db-tests.md`)*.

```ts
// ❌ Skips the role clients, base URL and token renewal; a token in code
import { test, expect } from '@playwright/test';
const res = await request.get(url, { headers: { Authorization: `Bearer ${TOKEN}` } });

// ✅ (sketch)
import { test, expect } from '../../../../utils/api/api';
test('API-02 admin can list things', async ({ admin }) => { … });
```

---

## Isolation

### 11. Every test runs on its own, in any order, on any data

Test environments change. No test relies on another test's record or on fixed counts; each test makes what it needs, with a unique name.

```ts
// ❌ Fixed count, and depends on what another test created
expect(meta.total).toBe(15);
const thing = (await listThings(client)).find((t) => t.name === 'Test Thing');

// ✅ (sketch) A property that holds on any data, and a unique name per test
expect(meta.total).toBeGreaterThanOrEqual(data.length);
const name = uniqueName('API Test Thing');
```

Fixed counts only against seed data the project controls. If the data a test needs isn't there, `test.skip` with the reason — never pass silently.

### 12. Writes are switched off by default, recognisable, and reported

Every `describe` block of write tests starts by skipping unless the write switch is on — on the block, not the whole spec, so read-only tests in the same file still run *(this repo: `test.skip(!WRITE_ENABLED, WRITE_SKIP_REASON)`)*; every record name starts with the project's test prefix — check it in review if nothing in the code enforces it; creates go through helpers that track what they made, and `afterAll` prints the list.

Cleanup depends on the project (Test Environment):

- **Cleanup allowed:** delete what *this run* tracked, through the API, in `afterAll` — never by name pattern, never other people's records. A failed cleanup is reported, never swallowed, and never hides the test's own result.
- **Cleanup not possible** (shared environment, no delete): never add cleanup, deletes or DB writes, and never repeat write tests (`--repeat-each`) — each repeat leaves more records.

---

## Waiting

### 13. No fixed sleeps

API calls are awaited; there's nothing to sleep for. If a value appears later (a background job), poll for it with a timeout.

```ts
// ❌
await new Promise((r) => setTimeout(r, 3000));

// ✅ (sketch) The record is indexed by a background job, which the AC allows up to 10 s
await expect.poll(() => countThingsNamed(client, name), { timeout: 10_000 }).toBe(1);
```

---

## Scope

### 14. One behaviour per test, titled with its ID

Title: `<ID> <what it proves>`, with the ID from the test pack (the scheme is in Test Environment). Variants of one row share the ID plus a letter (`API-10b`).

```ts
// ❌
test('thing test 3', …);

// ✅
test('API-29 empty name is rejected', …);
```

Each test checks the one or two things its row is about; it doesn't repeat checks another test owns.

---

## Evidence

### 15. Record what the environment actually returned

Expected statuses often start as assumptions and turn out different *(this repo: 409 for duplicates was 400 in run 5)*. Record the real status and observations in the test report, so the test pack can be updated and the assertion pinned (rule 2). *(This repo: `recordStatus`, `note`.)*

---

## Bugs

### 16. Never make a test green to hide an app bug

If the test matches the test pack and the API is wrong, keep the correct assertion and let the test go red, with the defect ID in a comment. When the bug is fixed, the test goes green without any change.

```ts
// ❌ Loosened to match today's API
expect([201, 400]).toContain(res.status());

// ✅ (this repo, API-27, DEF-1)
// Fails on QA (run 4): 400 "Image is required". VGU-13152 TC 3.5 says the logo is optional → defect.
expect(res.status(), 'logo is optional (VGU-13152 TC 3.5)').toBe(201);
```

Why not `test.fail()`: it passes on *any* failure, including a broken setup, so it can't tell the defect from a new problem. The only exception is a CI that needs a green suite, where each `test.fail()` is paired with a test proving its setup works, decided for API and UI tests together *(this repo: `workflows/test-automation-workflow.md` step 5)*.

If another defect blocks a test's setup, change the setup so the test reaches its own check, and leave the defect to its own test.

---

## Proof

### 17. A test isn't done until you've seen it fail

| Check | How |
| --- | --- |
| Passes | Run the one test against the test environment (`-g "<ID>"`) |
| **Can fail** | First choice: change the **input** so the app's correct answer is different (a valid name for a "rejected" test, another role for an access test) — it must go red **at its assertion**, with a clear message. Changing only the expected value proves the line runs, not that it catches a bug. Write tests: once, in an approved write run |
| Not flaky | Read-only tests: `--repeat-each=5`. Write tests only where repeats are allowed (rule 12). *(This repo: debugging uses other counts — 3 to reproduce a failure, 10 to chase a flaky test, workflow step 5)* |
| Independent | Whole suite with the other specs, using the project's worker setting |
| Traceable | Type check passes; titles match the test pack (this repo: `pnpm typecheck`, `pnpm trace`) |

---

## Access: other users' records and tokens

### 18. A role allowed on an endpoint isn't allowed on every record

The most common access bug is not "wrong role on the endpoint" but "right role, someone else's record": change the ID in the URL or body and get another user's data (IDOR). Wherever records belong to a user or team, test it.

```ts
// ✅ (sketch — a write test, behind the write switch) Alice may not read Bob's order
const bobsOrder = await createOrder(bob, { name: uniqueName('API Test Order') });
const res = await alice.get(EP.order(bobsOrder.id));
expect(res.status()).toBe(EXPECTED_REFUSAL);               // 403 or 404, from the test pack
expect(await res.text()).not.toContain(bobsOrder.name);    // nothing of Bob's comes back (not the ID: an error message may repeat it)
```

Where both users already have records, a read-only version needs no write. Do the same for updates and deletes by ID, and for IDs in request bodies (`ownerId`, `teamId`). Like every test, these need a row in the test pack first *(this repo: `CLAUDE.md` rule 1 asks for them)*.

### 19. No session, a bad token and the wrong role are different failures

Each is a separate test with its own expected status — usually 401 for no / expired / tampered token, 403 for a valid user without the right role. One "4xx" test for all of them misses the case where a bad token is *accepted*.

```ts
// ✅ (sketch) `tampered` is a fixture from utils/api/api.ts — the spec never builds or holds a token (rule 10)
expect((await anon.get(EP.things)).status(), 'no session').toBe(401);
expect((await tampered.get(EP.things)).status(), 'tampered token').toBe(401);
expect((await employee.get(EP.things)).status(), 'signed in, wrong role').toBe(403);
```

If the role clients renew tokens and retry on a 401, a token test must use a client without that retry — otherwise the retry hides the answer under test.

---

## Tricks

### 20. No tricks that turn red into green

Each of these makes a failing test pass without fixing anything. Don't use them; in review, each is a must-fix.

| Trick | Why it hides failures |
| --- | --- |
| `retries` > 0 (config or `test.describe.configure`) | A test that fails then passes is reported as passed; flaky = a finding, not noise |
| `expect.soft` for the check the test is about | The test carries on and can end without the failure being noticed |
| A `{ timeout }` above the default for that wait (the `expect` / poll default for an `expect`, the test default for a test) with no comment saying why | Hides a slow or stuck response instead of reporting it. A poll for a background job (rule 13) is fine when the comment says what it waits for |
| `try { … } catch {}` around a request or assertion | Swallows the failure |
| `test.fail()` on a known defect | Passes on any failure, including a broken setup (rule 16; the one CI exception is there) |
| `test.fixme()` on a known defect | The test doesn't run, so the defect is never re-checked. `fixme` is only for a test that can't run yet, and its title says why: a gap or data-question ID (`Gn`, `Dn`), or a precondition that can't be produced yet *(this repo: API-04, no way to get an expired token)* |
| An early `return` before the assertions | Passes without checking anything. The one exception is rule 4's accepted outcome (the test pack lists "blocked", the title says so, and the outcome is recorded) |

---

## Before you commit

- [ ] Every assertion can fail, and I've seen it fail at the assertion — by changing the input
- [ ] Exact status once it's known; expected values from the test pack, not the response
- [ ] Body read, not just status; gateway / firewall answers told apart
- [ ] Writes read back; rejections check nothing was created
- [ ] Access: status and no leaked data; other users' records; 401 vs 403 separately
- [ ] Requests via `utils/api/api.ts`, checks via `utils/api/assertions.ts`; `test` from `../../../../utils/api/api`
- [ ] No tokens, fixed counts, record IDs or URLs from one environment in tests
- [ ] Writes behind the switch, named with the test prefix, reported; cleanup only as the project allows
- [ ] No sleeps; `expect.poll` only for values that arrive later
- [ ] Title starts with the ID
- [ ] Known defects stay red with the defect ID, assertion unchanged
- [ ] None of the tricks in rule 20; `fixme` only with its reason in the title; no `.only`, unexplained `skip`, debug logs or leftover code

---

## This repo: where the code doesn't follow these yet

Found 2026-12-03; rows for rules 1, 2, 5, 6, 8, 12, 14, 16 and 20 fixed the same day. Delete this section when copying the rules to another project.

| Rule | Where | What |
| --- | --- | --- |
| 18 | — | No tests for another user's record. L&D records may not be per-user; check the AC before adding any |
| 19 | `auth/auth.ts` | Clients signed in with a role token or refresh token retry once on a 401 (fixed `VYAGUTA_AUTH_*` / `VYAGUTA_COOKIE_*` clients don't). There is no dedicated no-retry or tampered-token fixture, so 401 tests exist only for `anon` |
