/**
 * E2 — GET /api/core/certification-issuers and E6 — GET /api/core/certification-tags.
 * Read-only: safe to run on shared QA. IDs match the API test pack §3.2 and §3.4.
 */
import { test, expect, EP, SEED_S, recordStatus, allCertifications, listIssuers, listTags } from '../../../../utils/api/api';
import { expectIssuerShape, expectTagShape, expectListRejected } from '../../../../utils/api/assertions';

test.describe('E2 issuers', () => {
  test('API-21 issuers are listed, sorted by name', async ({ ld }) => {
    const issuers = await listIssuers(ld);
    expect(issuers.length).toBeGreaterThan(0);
    const names = issuers.map((i) => i.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    expect(names).toEqual(sorted);
  });

  test('API-23 certificationCount matches the certifications list for every issuer', async ({ ld }) => {
    const issuers = await listIssuers(ld);
    for (const issuer of issuers) {
      const certs = await allCertifications(ld, { issuerIds: String(issuer.id) });
      expect(issuer.certificationCount, `${issuer.name}`).toBe(certs.length);
    }
  });

  test('API-24 no session is rejected', async ({ anon }, testInfo) => {
    await expectListRejected(testInfo, 'no session', anon, EP.issuers, 401);
  });

  test('API-25 Employee access to the issuer list (recorded until A6 is answered)', async ({ emp }, testInfo) => {
    const res = await emp.get(EP.issuers);
    recordStatus(testInfo, 'employee', res);
    expect(res.status()).toBeLessThan(500);
  });

  test('API-26 every issuer has the captured shape', async ({ ld }) => {
    (await listIssuers(ld)).forEach(expectIssuerShape);
  });

  test('API-22 special-character and accented issuer names come back byte-for-byte (seed S)', async ({ ld }) => {
    test.skip(!SEED_S, 'Needs seed dataset S from the VGU-13149 matrix');
    const names = (await listIssuers(ld)).map((i) => i.name);
    expect(names).toContain('Test & Co. (Cert) #1');
    expect(names).toContain('Académie Française');
  });
});

test.describe('E6 tags', () => {
  test('API-63 tags are listed; an unchanged list returns 304 with its ETag', async ({ ld }) => {
    (await listTags(ld)).forEach(expectTagShape);
    const first = await ld.get(EP.tags);
    const etag = first.headers()['etag'];
    test.skip(!etag, 'No ETag sent');
    const second = await ld.get(EP.tags, { headers: { 'if-none-match': etag } });
    expect(second.status()).toBe(304);
  });
});
