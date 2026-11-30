import { test } from '@playwright/test';
import { authFile, exchangeRefreshToken, jwtExpiry, writeSaved, ROLE_LABEL, type Role } from './auth';

/**
 * Manual sign-in for one role (pnpm login:as ld | sa | emp | any role in ROLES). Not needed when
 * VYAGUTA_TOKEN_<ROLE> is set (tokens then come from /api/auth/authorize). Otherwise needed only
 * when the saved refresh token has expired. Every test run gets its own fresh access token from it.
 *
 * 1. A browser opens on the QA site.
 * 2. YOU sign in with that role's Google test account (Claude never types credentials).
 * 3. Nothing else to do: as soon as the app sets its `refreshToken` cookie, the token is checked
 *    against /api/auth/token and saved to .auth/<role>.json (gitignored). The browser then closes.
 *
 * Delete .auth/<role>.json to sign out.
 */
test('sign in and save the refresh token', async ({ page, baseURL }, testInfo) => {
  const role = testInfo.project.metadata.role as Role;
  await page.goto('/');

  // Wait (up to the project timeout) for the app to set its token cookies after Google sign-in.
  let refreshToken: string | undefined;
  console.log(`Sign in as the ${ROLE_LABEL[role]} test account in the browser window…`);
  while (!refreshToken) {
    const cookies = await page.context().cookies(baseURL);
    refreshToken = cookies.find((c) => c.name === 'refreshToken')?.value;
    if (!refreshToken) await page.waitForTimeout(1000);
  }

  // Prove the refresh token works before saving it.
  const { accessToken, refreshToken: rotated } = await exchangeRefreshToken(baseURL!, refreshToken);
  writeSaved(role, { refreshToken: rotated ?? refreshToken, accessToken });

  const exp = jwtExpiry(accessToken);
  console.log(
    `Saved ${ROLE_LABEL[role]} refresh token to ${authFile(role)}.` +
      (exp ? ` Access tokens last until ~${new Date(exp * 1000).toLocaleTimeString()} and are refreshed automatically.` : ''),
  );
});
