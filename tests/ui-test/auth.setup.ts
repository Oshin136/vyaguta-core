/**
 * Sign-in for UI tests, once per run and per role (the `ui-setup` project; the `ui` project depends on it).
 * Like a login setup that fills the sign-in form and saves `storageState`, except that nothing is typed: this app signs in
 * with Google, so the session cookies are built from the role token (auth/auth.ts browserCookies, the same
 * VYAGUTA_TOKEN_<ROLE> the API clients use). The signed-in state is checked, then saved to .auth/<role>.state.json
 * (gitignored) as the `storageState` of the `ui` project (playwright.config.ts). A role without credentials skips here,
 * and its UI tests skip with the reason.
 */
import { test as setup, expect } from '@playwright/test';
import { browserCookies, AuthError, ROLE_NAMES, ROLE_LABEL, stateFile } from '../../auth/auth';

for (const role of ROLE_NAMES) {
  setup(`authenticate as ${ROLE_LABEL[role]}`, async ({ browser, baseURL }) => {
    let cookies;
    try {
      cookies = await browserCookies(role, baseURL!);
    } catch (e) {
      if (e instanceof AuthError) setup.skip(true, e.message);
      throw e;
    }
    const context = await browser.newContext({ baseURL });
    await context.addCookies(cookies);
    const page = await context.newPage();
    await page.goto('/');
    // Proves the session is signed in (the sign-in page has no profile link).
    await expect(page.getByRole('link', { name: 'View Profile' })).toBeVisible();
    await context.storageState({ path: stateFile(role) });
    await context.close();
  });
}
