/**
 * Is the QA database reachable?   Run: pnpm db:ping
 * Read-only: opens a READ ONLY session and runs `SELECT 1`. Exit code 0 = connected, 1 = not.
 */
import { checkDbConnection } from '../db-tests/support/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  /* no .env — checkDbConnection reports the missing settings */
}

const status = await checkDbConnection();
console.log(
  status.connected
    ? `Database connected (${status.ms} ms)`
    : `Database NOT connected (${status.ms} ms): ${status.error}`,
);
process.exit(status.connected ? 0 : 1);
