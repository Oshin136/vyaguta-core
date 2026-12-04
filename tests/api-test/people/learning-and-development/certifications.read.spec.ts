/**
 * E1 — GET /api/core/certifications (VGU-13149). Read-only: safe to run on shared QA.
 * Test IDs match api-test-packs/VGU-13148-certifications-api-test-pack.md §3.1.
 *
 * Shared QA data changes, so most tests check properties (every result matches the search,
 * nothing matching is missing) instead of fixed counts. Fixed counts from seed dataset S run
 * only with SEED_S=1.
 */
import {
  test, expect, EP, SEED_S, note,
  allCertifications, listCertifications, listIssuers, matchesSearch, ids, requireCertificationByName,
} from '../../../../utils/api/api';
import {
  expectCertificationShape, expectCounts, expectListRejected, probeCertifications, blockedAtEdge,
} from '../../../../utils/api/assertions';

test.describe('E1 list certifications — access', () => {
  test('API-01 L&D can list certifications', async ({ ld }) => {
    const { data, meta } = await listCertifications(ld);
    expect(Array.isArray(data)).toBe(true);
    expect(meta.page).toBe(1);
    expect(meta.total).toBeGreaterThanOrEqual(data.length);
    if (meta.total <= 40) expect(data.length).toBe(meta.total);
  });

  test('API-02 Super Admin can list certifications', async ({ sa }) => {
    const { data, meta } = await listCertifications(sa);
    expect(meta.total).toBeGreaterThanOrEqual(data.length);
  });

  test('API-03 no session is rejected', async ({ anon }, testInfo) => {
    await expectListRejected(testInfo, 'no session', anon, EP.certifications, 401, { page: 1, size: 40 });
  });

  test.fixme('API-04 expired session is rejected (no expired token can be produced yet)', async () => {
    // Needs an access token that has expired. an old access token copied from DevTools (runs never
    // reuse it); once it's past its expiry, send it as a fixed "Authorization: Bearer" header here.
  });

  test('API-05 Employee cannot list certifications', async ({ emp }, testInfo) => {
    await expectListRejected(testInfo, 'employee', emp, EP.certifications, 403, { page: 1, size: 40 }); // 403 confirmed in run 6
  });
});

test.describe('E1 list certifications — response', () => {
  test('API-06 every item has the captured shape', async ({ ld }) => {
    const all = await allCertifications(ld);
    expect(all.length).toBeGreaterThan(0);
    all.forEach((c) => expectCertificationShape(c));
  });

  test('API-19 the same GET twice returns the same body', async ({ ld }) => {
    const a = await listCertifications(ld);
    const b = await listCertifications(ld);
    expect(b).toEqual(a);
  });

  test('API-20 response time (recorded, no target yet — A4)', async ({ ld }, testInfo) => {
    const start = Date.now();
    await listCertifications(ld);
    note(testInfo, 'response-time-ms', String(Date.now() - start)); // capture baseline: 280–420 ms
  });

  test('API-68 inactive certifications (recorded until G23 is answered)', async ({ ld }, testInfo) => {
    const all = await allCertifications(ld);
    const inactive = all.filter((c) => !c.isActive);
    note(testInfo, 'inactive-in-list', `${inactive.length} of ${all.length}`);
  });
});

test.describe('E1 list certifications — search (q)', () => {
  test('API-10 search returns exactly the certifications whose name or tag contains the term', async ({ ld }) => {
    const all = await allCertifications(ld);
    test.skip(all.length === 0, 'No certifications on this environment');
    // Use a term taken from real data, so the test works on any environment.
    const term = all[0].name.slice(0, 3);
    const found = await allCertifications(ld, { q: term });
    found.forEach((c) => expect(matchesSearch(c, term), `"${c.name}" matches "${term}"`).toBe(true));
    expect(ids(found)).toEqual(ids(all.filter((c) => matchesSearch(c, term))));
  });

  test('API-10b search is case-insensitive', async ({ ld }) => {
    const all = await allCertifications(ld);
    test.skip(all.length === 0, 'No certifications on this environment');
    const term = all[0].name.slice(0, 4);
    const lower = await allCertifications(ld, { q: term.toLowerCase() });
    const upper = await allCertifications(ld, { q: term.toUpperCase() });
    expect(ids(upper)).toEqual(ids(lower));
  });

  // Terms are 2+ characters: one-character searches are ignored by the API (API-71).
  // Each term is built from real data so that a SQL LIKE wildcard WOULD match something:
  // "AWS%Practitioner" (% between two real words) and "A_S" (_ in place of a real letter).
  for (const [id, label, wildcard] of [['API-11a', '%', '%'], ['API-11b', '_', '_']] as const) {
    test(`${id} "${label}" inside a term is matched literally, not as a wildcard`, async ({ ld }) => {
      const all = await allCertifications(ld);
      const sample = all.find((c) => c.name.split(' ').length >= 2 && c.name.length >= 3);
      test.skip(!sample, 'Needs a certification with a multi-word name');
      const words = sample!.name.split(' ');
      const term =
        wildcard === '%'
          ? `${words[0]}%${words[words.length - 1]}` // wildcard would match the sample
          : `${sample!.name[0]}_${sample!.name[2]}`; // wildcard would match the sample's first 3 letters
      const found = await allCertifications(ld, { q: term });
      expect(ids(found), `results for "${term}"`).toEqual(ids(all.filter((c) => matchesSearch(c, term))));
    });
  }

  // A firewall in front of the API may block obvious attack strings (blockedAtEdge). That is a safe
  // outcome; so is the app treating the term as text.
  test('API-12 SQL injection in q is blocked or treated as text', async ({ ld }, testInfo) => {
    const q = "' OR '1'='1";
    const res = await probeCertifications(testInfo, 'sql injection', ld, { q });
    if (blockedAtEdge(res)) return note(testInfo, 'outcome', 'blocked by the firewall (HTML 403) before reaching the app');
    expect(res.status()).toBe(200);
    const all = await allCertifications(ld);
    const { data } = await res.json();
    expect(ids(data)).toEqual(ids(all.filter((c) => matchesSearch(c, q))));
  });

  test('API-13 script in q is blocked or comes back as JSON, never as an HTML page from the app', async ({ ld }, testInfo) => {
    const res = await probeCertifications(testInfo, 'script in q', ld, { q: '<img src=x onerror=alert(1)>' });
    if (blockedAtEdge(res)) return note(testInfo, 'outcome', 'blocked by the firewall (HTML 403) before reaching the app');
    expect(res.headers()['content-type']).toContain('application/json');
  });

  test('API-71 one-character searches are ignored (recorded until G4 is answered)', async ({ ld }, testInfo) => {
    const all = await allCertifications(ld);
    // A letter that appears in no name or tag: if search applied, the result would be empty.
    const unused = 'qxzjvkw'.split('').find((ch) => !all.some((c) => matchesSearch(c, ch)));
    test.skip(!unused, 'Every candidate letter appears in the data');
    const found = await allCertifications(ld, { q: unused! });
    note(testInfo, 'one-character search', `q="${unused}" returned ${found.length} of ${all.length} (none contain it)`);
    expect(found.length, 'observed on QA 2026-11-30: one-character search returns everything').toBe(all.length);
  });

  test('API-18 very long search term never causes a server error (G6)', async ({ ld }, testInfo) => {
    await probeCertifications(testInfo, 'q of 1000 chars', ld, { q: 'A'.repeat(1000) });
  });
});

test.describe('E1 list certifications — issuer filter (issuerIds)', () => {
  test('API-14 one issuer returns only that issuer; two issuers combine with OR', async ({ ld }) => {
    const issuers = (await listIssuers(ld)).filter((i) => i.certificationCount > 0);
    test.skip(issuers.length < 2, 'Needs two issuers with certifications');
    const [a, b] = issuers;
    const onlyA = await allCertifications(ld, { issuerIds: String(a.id) });
    const onlyB = await allCertifications(ld, { issuerIds: String(b.id) });
    onlyA.forEach((c) => expect(c.issuer.id).toBe(a.id));
    const both = await allCertifications(ld, { issuerIds: `${a.id},${b.id}` });
    expect(ids(both)).toEqual(ids([...onlyA, ...onlyB]));
  });

  test('API-15 issuer + search combine with AND', async ({ ld }) => {
    const issuers = (await listIssuers(ld)).filter((i) => i.certificationCount > 0);
    test.skip(issuers.length === 0, 'Needs an issuer with certifications');
    const issuer = issuers[0];
    const ofIssuer = await allCertifications(ld, { issuerIds: String(issuer.id) });
    const term = ofIssuer[0].name.slice(0, 3);
    const found = await allCertifications(ld, { issuerIds: String(issuer.id), q: term });
    expect(ids(found)).toEqual(ids(ofIssuer.filter((c) => matchesSearch(c, term))));
  });

  test('API-16 unknown issuer ID never causes a server error', async ({ ld }, testInfo) => {
    const res = await probeCertifications(testInfo, 'issuerIds=999999', ld, { issuerIds: '999999' });
    if (res.ok()) expect((await res.json()).data).toEqual([]);
  });

  for (const [id, bad] of [['API-17a', 'abc'], ['API-17b', '1,,3'], ['API-17c', '']] as const) {
    test(`${id} malformed issuerIds "${bad}" never causes a server error`, async ({ ld }, testInfo) => {
      await probeCertifications(testInfo, `issuerIds="${bad}"`, ld, { issuerIds: bad });
    });
  }

  test('API-67 meta.total is the filtered total', async ({ ld }) => {
    const issuers = (await listIssuers(ld)).filter((i) => i.certificationCount > 0);
    test.skip(issuers.length === 0, 'Needs an issuer with certifications');
    const { meta } = await listCertifications(ld, { issuerIds: String(issuers[0].id) });
    const all = await listCertifications(ld);
    expect(meta.total).toBe((await allCertifications(ld, { issuerIds: String(issuers[0].id) })).length);
    expect(meta.total).toBeLessThanOrEqual(all.meta.total);
  });
});

test.describe('E1 list certifications — pagination (G22)', () => {
  test('API-64 pages do not overlap and together contain every certification', async ({ ld }) => {
    const all = await allCertifications(ld);
    test.skip(all.length < 2, 'Needs at least 2 certifications');
    const size = Math.max(1, Math.floor(all.length / 2)); // force at least 2 pages
    const seen: number[] = [];
    for (let page = 1; seen.length < all.length && page <= 50; page++) {
      const { data, meta } = await listCertifications(ld, { page, size });
      expect(meta.page).toBe(page);
      seen.push(...data.map((c) => c.id));
    }
    expect(new Set(seen).size, 'no certification appears on two pages').toBe(seen.length);
    expect(seen.sort((a, b) => a - b)).toEqual(ids(all));
  });

  test('API-65 a page past the end is empty and keeps the same total', async ({ ld }) => {
    const first = await listCertifications(ld);
    const past = await listCertifications(ld, { page: 999 });
    expect(past.data).toEqual([]);
    expect(past.meta.total).toBe(first.meta.total);
  });

  for (const [id, params] of [
    ['API-66a', { size: 0 }], ['API-66b', { size: -1 }], ['API-66c', { size: 1 }],
    ['API-66d', { size: 100000 }], ['API-66e', { page: 0 }], ['API-66f', { page: -1 }],
  ] as [string, Record<string, number>][]) {
    test(`${id} ${JSON.stringify(params)} never causes a server error`, async ({ ld }, testInfo) => {
      await probeCertifications(testInfo, JSON.stringify(params), ld, params);
    });
  }
});

test.describe('E1 — seed dataset S only (SEED_S=1)', () => {
  test.skip(!SEED_S, 'Needs seed dataset S from the VGU-13149 matrix');

  test('API-07 C1 counts: 1 expiring soon, 1 overdue (holders recorded for G3)', async ({ ld }, testInfo) => {
    await expectCounts(ld, 'AWS Solutions Architect', { expiringSoon: 1, overdue: 1 });
    const c1 = await requireCertificationByName(ld, 'AWS Solutions Architect');
    // Holders is 2 if the expired holder (U3) is left out, 3 if it counts: VGU-13149 G3
    note(testInfo, 'G3 C1 holders', `holders=${c1.holders} (U1 valid, U2 expiring, U3 expired)`);
  });

  test('API-08 expiry boundaries (C4, C13, C14; C3 and C5 recorded for G1 / G2)', async ({ ld }, testInfo) => {
    await expectCounts(ld, 'CKA', { expiringSoon: 0, overdue: 0 }); // D0 + T + 1
    await expectCounts(ld, 'GDPR Practitioner', { expiringSoon: 1, overdue: 0 }); // D0 + T − 1
    await expectCounts(ld, 'Six Sigma Green Belt', { expiringSoon: 0, overdue: 1 }); // D0 − 1
    const c3 = await requireCertificationByName(ld, 'CISSP'); // D0 + T — G1
    const c5 = await requireCertificationByName(ld, 'CKAD'); // D0 — G2
    note(testInfo, 'G1 C3 (D0+T)', `expiringSoon=${c3.expiringSoon} overdue=${c3.overdue}`);
    note(testInfo, 'G2 C5 (D0)', `expiringSoon=${c5.expiringSoon} overdue=${c5.overdue}`);
    expect((c5.expiringSoon ?? 0) + (c5.overdue ?? 0), 'counted in exactly one column').toBe(1);
  });

  test('API-09 duplicate link and deactivated holder (recorded for G3)', async ({ ld }, testInfo) => {
    const c11 = await requireCertificationByName(ld, 'ITIL 4');
    const c12 = await requireCertificationByName(ld, 'PRINCE2');
    note(testInfo, 'G3', `C11 holders=${c11.holders} (user linked twice); C12 holders=${c12.holders} (deactivated user)`);
  });
});
