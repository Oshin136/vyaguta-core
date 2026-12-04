import { defineConfig } from '@playwright/test';
import { stateFile } from './auth/auth';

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
 * Base URL comes from VYAGUTA_BASE_URL in .env (the QA environment). Never production.
 */
const baseURL = process.env.VYAGUTA_BASE_URL;
if (!baseURL) throw new Error('Set VYAGUTA_BASE_URL in .env to the QA base URL (not kept in the repo). Never production.');

export default defineConfig({
  timeout: 30_000,
  fullyParallel: false,
  workers: 1, // shared QA data: keep requests sequential and predictable
  // JSON keeps the `actual-status` annotations of every run, even when --reporter overrides the others.
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/api-results.json' }]],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    // The API tests themselves. Each test picks its role through utils/api/api.ts.
    { name: 'api', testDir: './tests/api-test', testMatch: /\.spec\.ts$/ },
    // UI sign-in, once per run: saves .auth/<role>.state.json from the role token (tests/ui-test/auth.setup.ts).
    { name: 'ui-setup', testDir: './tests/ui-test', testMatch: /auth\.setup\.ts/ },
    // UI tests (tests/ui-test/): each starts signed in as L&D from that saved state (storageState); a describe block can switch role. Running this project runs ui-setup first.
    { name: 'ui', testDir: './tests/ui-test', testMatch: /\.spec\.ts$/, dependencies: ['ui-setup'], use: { storageState: stateFile('ld') } },
    // Database tests (tests/db-test/): call the API, then read the QA database (read-only). Need DB_CHECKS=1. Depends on ui-setup because DB-02 opens the page.
    { name: 'db', testDir: './tests/db-test', testMatch: /\.spec\.ts$/, dependencies: ['ui-setup'] },
  ],
});
