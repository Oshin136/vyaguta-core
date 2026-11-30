/**
 * Sign in once as a role in a browser and save its refresh token.   Run: pnpm login:as <role>
 * e.g. pnpm login:as ld. Roles are listed in ROLES (auth/auth.ts); Playwright lists
 * the available login-<role> projects if the role is unknown.
 */
import { spawnSync } from 'node:child_process';

const role = process.argv[2];
if (!role || !/^[a-z]+$/.test(role)) {
  console.error('Usage: pnpm login:as <role>   e.g. pnpm login:as ld   (roles: ROLES in auth/auth.ts)');
  process.exit(1);
}

// `role` is lower-case letters only, so it is safe in a shell command (needed on Windows to find playwright.cmd).
const run = spawnSync(`playwright test --project=login-${role}`, { stdio: 'inherit', shell: true });
process.exit(run.status ?? 1);
