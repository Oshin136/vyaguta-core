/**
 * E3 — POST /api/core/certification-issuers (VGU-13152), multipart: name, logo.
 * IDs match the API test pack §3.3 (API-nn).
 *
 * ⚠ WRITE TESTS: successful creates leave issuers on QA, and there is no delete endpoint.
 * Skipped unless API_WRITE=1. Every created issuer is named "API Test …". Created
 * issuers are NOT deleted — afterAll reports their IDs.
 */
import {
  test, expect, EP, WRITE_ENABLED, WRITE_SKIP_REASON, recordStatus, note,
  listIssuers, countIssuersNamed, createIssuer, createdIssuerOf, trackIssuer, createdSummary,
} from './support/api';
import {
  expectNoServerError, expectRejected, expectParallelCreatesStoreOne, errorBodyKeys,
  expectIssuerRejected,
} from './support/assertions';
import { uniqueName, file, VALID_LOGO, PNG_1X1, pngOfSize, GIF_1X1, PDF_MIN, SVG_XSS, FAKE_PNG } from './support/test-data';

test.describe('E3 create issuer', () => {
  test.skip(!WRITE_ENABLED, WRITE_SKIP_REASON);

  test.afterAll(() => {
    // There is no delete endpoint, so nothing is cleaned up.
    console.warn(createdSummary());
  });

  test('API-27 create without a logo', async ({ ld }, testInfo) => {
    const name = uniqueName('API Test Issuer');
    const res = await createIssuer(ld, name, null);
    recordStatus(testInfo, 'no logo', res);
    // Fails on QA (run 4): 400 "Image is required". VGU-13152 TC 3.5 says the logo is optional → defect.
    expect(res.status(), 'logo is optional (VGU-13152 TC 3.5)').toBe(201);
    const data = await createdIssuerOf(res);
    expect(data.name).toBe(name);
    note(testInfo, 'logoUrl without a logo', JSON.stringify(data.logoUrl));
    expect(await countIssuersNamed(ld, name)).toBe(1);
  });

  test('API-28 create with a PNG logo; the logo URL serves an image', async ({ sa }, testInfo) => {
    const name = uniqueName('API Test Issuer');
    const res = await createIssuer(sa, name, file('logo.png', 'image/png', PNG_1X1));
    expect(res.status()).toBe(201);
    const data = await createdIssuerOf(res);
    expect(data.logoUrl).toBeTruthy();
    const img = await sa.get(data.logoUrl!);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toMatch(/^image\//);
  });

  test('API-29 empty name is rejected', async ({ ld }, testInfo) => {
    await expectIssuerRejected(testInfo, 'empty name', { as: ld, name: '' });
  });

  for (const [label, value] of [
    ['spaces', '   '],
    ['non-breaking spaces', '   '],
    ['tab + line feed', '\t\n'],
  ]) {
    test(`API-30 whitespace-only name (${label}) is rejected`, async ({ ld }, testInfo) => {
      await expectIssuerRejected(testInfo, label, { as: ld, name: value });
    });
  }

  test('API-31 missing name field is rejected', async ({ ld }, testInfo) => {
    const res = await createIssuer(ld, undefined, file('logo.png', 'image/png', PNG_1X1));
    recordStatus(testInfo, 'no name field', res);
    expectRejected(res);
  });

  test('API-32 JSON body with name null is rejected', async ({ ld }, testInfo) => {
    const res = await ld.post(EP.issuers, { data: { name: null } });
    recordStatus(testInfo, 'json null name', res);
    expectNoServerError(res);
    expectRejected(res);
  });

  test.fixme('API-33 name of exactly the max length is accepted, one more is rejected (needs the limit — VGU-13152 G1)', async () => {});

  // API-34 also covers API-36 (a retried create must not make a second issuer).
  test('API-34 duplicates: exact is rejected; case variant is rejected cleanly (G2)', async ({ ld }, testInfo) => {
    const name = uniqueName('API Test Issuer');
    expect((await createIssuer(ld, name)).status()).toBe(201);
    const dup = await createIssuer(ld, name);
    recordStatus(testInfo, 'exact duplicate', dup); // assumed 409
    expectRejected(dup);
    expect(await countIssuersNamed(ld, name)).toBe(1);
    // Whether the case variant is a duplicate is G2; either way it must never be a 500.
    const upper = await createIssuer(ld, name.toUpperCase());
    recordStatus(testInfo, 'upper-case duplicate (G2)', upper);
    expectNoServerError(upper);
  });

  test('API-35 two simultaneous creates with the same name create exactly one issuer', async ({ ld }, testInfo) => {
    const name = uniqueName('API Test Issuer');
    const [a, b] = await Promise.all([createIssuer(ld, name), createIssuer(ld, name)]);
    expectParallelCreatesStoreOne(testInfo, a, b);
    expect(await countIssuersNamed(ld, name)).toBe(1);
  });

  test('API-37 script in the name is stored as text, never executed', async ({ ld }, testInfo) => {
    const name = `API Test <script>alert('API37')</script> ${Date.now()}`;
    const res = await createIssuer(ld, name);
    recordStatus(testInfo, 'script name', res);
    expectNoServerError(res);
    if (res.status() === 201) {
      expect(await countIssuersNamed(ld, name)).toBe(1);
    }
  });

  test('API-38 SQL injection in the name leaves existing issuers intact', async ({ ld }, testInfo) => {
    const before = await listIssuers(ld);
    const res = await createIssuer(ld, `API Test'); DROP TABLE issuers;-- ${Date.now()}`);
    recordStatus(testInfo, 'sql injection name', res);
    expectNoServerError(res);
    const after = await listIssuers(ld);
    for (const i of before) expect(after.some((x) => x.id === i.id), `issuer ${i.id} still exists`).toBe(true);
  });

  test('API-39 extra fields (id, certificationCount, logoUrl) are ignored', async ({ ld }, testInfo) => {
    const name = uniqueName('API Test Issuer');
    const res = await trackIssuer(
      await ld.post(EP.issuers, {
        multipart: { name, logo: VALID_LOGO, id: '1', certificationCount: '99', logoUrl: 'https://example.com/x.png' },
      }),
    );
    expectNoServerError(res);
    if (res.status() === 201) {
      const created = (await listIssuers(ld)).find((i) => i.name === name)!;
      expect(created.id).not.toBe(1);
      expect(created.certificationCount).toBe(0);
      expect(created.logoUrl ?? '').not.toContain('example.com');
    }
  });

  for (const [bytes, expected] of [[2_097_151, 'accept'], [2_097_152, 'accept'], [2_097_153, 'reject'], [2_000_001, 'record']] as const) {
    test(`API-40 logo of ${bytes.toLocaleString('en')} bytes → ${expected}`, async ({ ld }, testInfo) => {
      const name = uniqueName('API Test Issuer');
      const res = await createIssuer(ld, name, file('logo.png', 'image/png', pngOfSize(bytes)));
      recordStatus(testInfo, `${bytes} bytes`, res);
      expectNoServerError(res);
      if (expected === 'accept') expect(res.status()).toBe(201);
      if (expected === 'reject') {
        expectRejected(res);
        expect(await countIssuersNamed(ld, name), 'no issuer was created').toBe(0);
      }
      // 2,000,001 bytes: accepted = "2 MB" means 2,097,152 bytes; rejected = 2,000,000 (VGU-13152 D2).
    });
  }

  for (const [label, logo] of [
    ['GIF', file('logo.gif', 'image/gif', GIF_1X1)],
    ['PDF', file('logo.pdf', 'application/pdf', PDF_MIN)],
    ['SVG with script', file('logo.svg', 'image/svg+xml', SVG_XSS)],
    ['text file named .png (MIME bypass — API-42)', file('logo.png', 'image/png', FAKE_PNG)],
  ] as const) {
    test(`API-41 logo rejected: ${label}`, async ({ ld }, testInfo) => {
      await expectIssuerRejected(testInfo, label, { as: ld, name: uniqueName('API Test Issuer'), logo });
    });
  }

  test('API-43 wrong Content-Type is rejected', async ({ ld }, testInfo) => {
    const res = await ld.post(EP.issuers, { data: 'name=API Test Issuer', headers: { 'content-type': 'text/plain' } });
    recordStatus(testInfo, 'text/plain body', res);
    expectNoServerError(res);
    expectRejected(res);
  });

  test('API-44 Employee cannot create an issuer', async ({ emp, ld }, testInfo) => {
    await expectIssuerRejected(testInfo, 'employee', { as: emp, reader: ld, name: uniqueName('API Test Issuer') }); // assumed 403
  });

  test('API-45 no session cannot create an issuer', async ({ anon, ld }, testInfo) => {
    await expectIssuerRejected(testInfo, 'no session', { as: anon, reader: ld, name: uniqueName('API Test Issuer') }); // assumed 401
  });

  test('API-46 error responses share one format (A5)', async ({ ld }, testInfo) => {
    const a = await createIssuer(ld, '');
    const b = await createIssuer(ld, undefined);
    const [ka, kb] = [await errorBodyKeys(a), await errorBodyKeys(b)];
    note(testInfo, 'error body keys', `empty name: {${ka}} · missing name: {${kb}}`);
    expect(ka).toBe(kb);
  });
});
