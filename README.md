# Vyaguta-core — QA assets

Test cases, test-data matrices and automated API tests for the Vyaguta HRIS L&D Certifications feature.

## Setup

1. Install Node 24 and pnpm, then run `pnpm install`. Use pnpm only, not npm or yarn.
2. Copy `.env.example` to `.env` and fill in the values. `.env` is gitignored, so never commit it.

## Commands

| Command | What it does |
|---------|--------------|
| `pnpm db:ping` | Checks that the QA database is reachable (see below) |
| `pnpm db:schema` | Prints the structure of the Certifications tables as JSON (read-only, no table rows). Written up in `db-schema/VGU-13148-certifications-db-schema.md` |
| `pnpm test:api` | Runs the API tests (read-only unless `API_WRITE=1`). Doesn't include the DB tests |
| `pnpm test:db` | Runs the database tests in `db-tests/`. Need `API_WRITE=1` and `DB_CHECKS=1`; they create records on QA |
| `pnpm test:api:list` | Lists the API tests without running them |
| `pnpm login:as <role>` (e.g. `pnpm login:as ld`) | Signs in once as that role in a browser and saves the session to `.auth/`. Roles are listed in `ROLES` in `auth/auth.ts` |
| `pnpm trace` | Checks the links between test-data matrices, the API test pack and `api-tests/` |
| `pnpm typecheck` | Type-checks the TypeScript |

How to run the API tests in detail: `api-test-packs/VGU-13148-certifications-api-test-pack.md` §7.

## Is the database connected?

```
pnpm db:ping
```

| Output | Meaning |
|--------|---------|
| `Database connected (1678 ms)` | Connected. Exit code 0 |
| `Database NOT connected (…): missing in .env: DB_HOST, …` | Those settings are empty in `.env` |
| `Database NOT connected (…): VYAGUTA_DB_ENV must be exactly "qa" …` | Set `VYAGUTA_DB_ENV=qa`. The check never connects anywhere else |
| `Database NOT connected (…): ETIMEDOUT …` or `ENOTFOUND …` | The database can't be reached from this machine. It's internal, so connect to the office network or VPN |
| `Database NOT connected (…): ER_ACCESS_DENIED_ERROR …` | Wrong `DB_USER` or `DB_PASSWORD` |

It needs these settings in `.env`: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` and `VYAGUTA_DB_ENV=qa`.

The check is read-only. It opens a read-only session, runs `SELECT 1` and disconnects. In code:

```ts
import { checkDbConnection } from './support/db'; // from a file in db-tests/

const { connected, ms, error } = await checkDbConnection(); // never throws
```

The QA database is shared with other teams. Read "Database Rules" in `CLAUDE.md` before writing any other query.
