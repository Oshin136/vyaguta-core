/**
 * The `test` every UI spec imports.
 *
 * - Sign-in is Playwright's standard setup + `storageState` pattern: the `ui` project (playwright.config.ts) starts every
 *   test signed in as L&D from the state saved by tests/ui-test/auth.setup.ts. A describe block picks another role with
 *   `test.use({ storageState: stateFile('emp') })`, or a logged-out browser with `test.use({ storageState: LOGGED_OUT })`.
 * - One fixture per page object (`certificationsPage`, `certificationDetailPage`, `header`), built on that `page`.
 * - The API role clients from utils/api/api.ts (`ld`, `sa`, `emp`, `anon`) for expected values (UI rule 3).
 * Rule 20: the test fails on any uncaught page error; console errors are not checked (not decided yet).
 */
import fs from 'node:fs';
import { expect } from '@playwright/test';
import { test as apiTest } from '../../../utils/api/api';
import { stateFile } from '../../../auth/auth';
import { CertificationDetailPage, CertificationsPage, Header } from '../../../pages';

export { stateFile };
/** `test.use({ storageState: LOGGED_OUT })` gives a describe block a clean, signed-out browser. */
export const LOGGED_OUT = { cookies: [], origins: [] };

type Fixtures = {
  certificationsPage: CertificationsPage;
  certificationDetailPage: CertificationDetailPage;
  header: Header;
};

export const test = apiTest.extend<Fixtures>({
  // Skip (with the reason) when a role has no saved sign-in, instead of failing on a missing file.
  storageState: async ({ storageState }, use, testInfo) => {
    if (typeof storageState === 'string' && !fs.existsSync(storageState)) {
      testInfo.skip(true, `No saved sign-in (${storageState}): set the role's VYAGUTA_TOKEN_<ROLE> in .env, then run the "ui" project (it runs "ui-setup" first).`);
    }
    await use(storageState);
  },

  page: async ({ page }, use) => {
    // The "Release Notes" dialog opens over the first page of a session and blocks clicks: close it when it shows.
    await page.addLocatorHandler(page.getByRole('dialog').filter({ hasText: 'Release Notes' }), () => page.keyboard.press('Escape'));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await use(page);
    expect(errors, 'uncaught errors in the page').toEqual([]);
  },

  certificationsPage: async ({ page }, use) => {
    await use(new CertificationsPage(page));
  },
  certificationDetailPage: async ({ page }, use) => {
    await use(new CertificationDetailPage(page));
  },
  header: async ({ page }, use) => {
    await use(new Header(page));
  },
});
export { expect };
