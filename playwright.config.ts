import { defineConfig } from '@playwright/test';
import { ROLE_NAMES } from './auth/auth';

// Load tokens and settings from .env (gitignored). Missing .env is fine.
try {
  process.loadEnvFile('.env');
} catch {
  /* no .env */
}

/**
 * API tests for L&D Certifications (VGU-13149, VGU-13151, VGU-13152).
 * Design and expected results: api-test-packs/VGU-13148-certifications-api-test-pack.md
 *
 * Base URL defaults to the QA environment. Never point this at production.
 */
const baseURL = process.env.VYAGUTA_BASE_URL ?? 'https://qa.vyaguta.lftechnology.com.np';

export default defineConfig({
  timeout: 30_000,
  fullyParallel: false,
  workers: 1, // shared QA data: keep requests sequential and predictable
  // JSON keeps the `actual-status` annotations of every run, even when --reporter overrides the others.
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/api-results.json' }]],
  use: { baseURL },
  projects: [
    // One-time manual sign-in per role (login-ld, login-sa, …), one for each role in ROLES (auth/auth.ts).
    // Opens a browser; you sign in yourself. Run with: pnpm login:as <role>
    ...ROLE_NAMES.map((role) => ({
      name: `login-${role}`,
      testDir: './auth',
      testMatch: /login\.setup\.ts/,
      metadata: { role },
      use: { headless: false },
      timeout: 600_000,
    })),
    // The API tests themselves. Each test picks its role through api-tests/support/api.ts.
    { name: 'api', testDir: './api-tests', testMatch: /\.spec\.ts$/ },
    // Database tests (db-tests/): call the API, then read the QA database (read-only). Need DB_CHECKS=1.
    { name: 'db', testDir: './db-tests', testMatch: /\.spec\.ts$/ },
  ],
});
