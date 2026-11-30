---
paths:
  - "auth/**"
  - "api-tests/**"
  - "db-tests/**"
  - "playwright.config.ts"
  - ".env.example"
---

# Names in code

Before you add a new kind of name (switch, env setting, helper pattern), add it to this table first.

| What | Rule | Example |
|------|------|---------|
| Test title | Starts with its ID, then what it proves | `'API-29 empty name is rejected'` |
| `describe` block | Starts with the endpoint ID | `'E3 create issuer'` |
| Variant of one test | Same ID + lower-case letter | `API-10b` |
| Helper that sends a request | Verb + entity | `listIssuers`, `createCertification`, `countIssuersNamed` |
| Helper that reads a response | `…Of` | `createdIssuerOf(res)` |
| Check that fails the test | `expect…` | `expectIssuerRejected`, `expectCertificationShape` |
| Records created on QA | Start with `TEST_NAME_PREFIX` (`API Test`) + `uniqueName()` | `API Test Issuer 20261130101500-4821` |
| Env settings | `VYAGUTA_*` for the app and auth, `DB_*` for the database. One old exception: `ACCESS_TOKEN`, still read as a fallback for `VYAGUTA_AUTH_LD` (`auth/auth.ts`). Don't add new names like it | `VYAGUTA_TOKEN_LD`, `DB_HOST` |
| On/off switches | UPPER_SNAKE, on only when `=1` | `API_WRITE=1`, `SEED_S=1`, `DB_CHECKS=1` |
| Role clients | The code names in `ROLES` (`auth/auth.ts`: today `ld`, `sa`, `emp`) plus `anon` — nothing else. New role = one line in `ROLES` | `async ({ ld, emp }) => …` |
