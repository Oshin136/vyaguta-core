/**
 * E7 — GET /api/core/certifications/{id}/holders (VGU-13150). Read-only: safe to run on shared QA.
 * Test IDs match api-test-packs/VGU-13150-certification-detail-api-test-pack.md §3.1.
 *
 * AI draft, code-reviewed 2026-12-04 and run (pack §7). Statuses 401 / 403 / 404 are pinned to what QA showed
 * (pack §2, runs 1 and 5); that is an observation, not a stated requirement (A2, A3).
 *
 * Most tests use the certification with the most holders on the environment and check properties
 * (every row matches, pages don't repeat rows), not counts. Fixed counts from seed dataset H
 * ("Cert H", VGU-13150 matrix) run only with SEED_H=1.
 */
import {
  test, expect, EP, SEED_H, note, type Holder, type HoldersMeta,
  listHolders, allHolders, holderIds, certificationWithMostHolders, unusedCertificationId,
  listDesignations, listDesignationAreas, requireIdByName, requireCertificationByName,
} from '../../../../utils/api/api';
import {
  expectListRejected, expectHolderShape, expectHoldersMeta, probeHolders, blockedAtEdge,
} from '../../../../utils/api/assertions';

/** The certification most tests read, or a skip when the environment has no holders at all. */
async function target(ld: Parameters<typeof certificationWithMostHolders>[0]) {
  const c = await certificationWithMostHolders(ld);
  test.skip(!c, 'No certification with holders on this environment');
  return c!;
}

test.describe('E7 holders — access', () => {
  test('API-72 no session is rejected', async ({ anon, ld }, testInfo) => {
    const c = await target(ld);
    await expectListRejected(testInfo, 'no session', anon, EP.holders(c.id), 401, { page: 1, size: 40 });
  });

  test.fixme('API-73 invalid token is rejected (no tampered-token fixture yet)', async () => {
    // Needs a client that sends its own malformed "Authorization" header and does not renew-and-retry
    // (api-tests.md rule 19). Add the fixture to code-names.md first, then expect 401 (assumed).
  });

  test('API-74 Employee cannot read the holders', async ({ emp, ld }, testInfo) => {
    const c = await target(ld);
    await expectListRejected(testInfo, 'employee', emp, EP.holders(c.id), 403, { page: 1, size: 40 }); // 403 seen in run 1 (12-03) and run 5 (12-04, 9 of 9), code 63f00db + uncommitted (G6)
  });

  test.fixme('API-102 expired session is rejected (no expired token can be produced yet)', async () => {
    // Same precondition as API-04: needs an access token that has expired.
  });
});

test.describe('E7 holders — response', () => {
  test('API-75 L&D gets the holders, with the captured fields', async ({ ld }) => {
    const c = await target(ld);
    const { data, meta } = await listHolders(ld, c.id);
    expect(data.length).toBeGreaterThan(0);
    data.forEach(expectHolderShape);
    expectHoldersMeta(meta);
    expect(meta.total, 'total follows the holders of the certification').toBeGreaterThanOrEqual(data.length);
    expect(meta.counts.all, 'All card equals total with no filter').toBe(meta.total);
  });

  test('API-76 Super Admin gets the same holders as L&D', async ({ sa, ld }) => {
    const c = await target(ld);
    const asLd = await allHolders(ld, c.id);
    const asSa = await allHolders(sa, c.id);
    expect(holderIds(asSa)).toEqual(holderIds(asLd));
  });

  test('API-77 a certification that does not exist is rejected', async ({ ld }, testInfo) => {
    const id = await unusedCertificationId(ld);
    await expectListRejected(testInfo, `holders of ${id}`, ld, EP.holders(id), 404, { page: 1, size: 40 }); // 404 seen in run 1 (12-03) and run 5 (12-04, 9 of 9), code 63f00db + uncommitted (G7)
  });
});

test.describe('E7 holders — page size', () => {
  // "At most N rows" can only fail when the certification has more than N holders.
  test('API-78 with no size, at most 40 rows come back', async ({ ld }) => {
    const c = await target(ld);
    test.skip((c.holders ?? 0) <= 40, 'Needs a certification with more than 40 holders');
    const res = await ld.get(EP.holders(c.id)); // no page, no size
    expect(res.status()).toBe(200);
    const { data } = await res.json();
    expect(data.length).toBeLessThanOrEqual(40);
    // meta.size is not asserted: it was the rows returned, not the size asked for (pack N1).
  });

  for (const [id, size] of [['API-79', 10], ['API-80', 15], ['API-81', 20]] as const) {
    test(`${id} size ${size} returns exactly ${size} rows when there are more holders`, async ({ ld }) => {
      const c = await target(ld);
      test.skip((c.holders ?? 0) <= size, `Needs a certification with more than ${size} holders`);
      const { data, meta } = await listHolders(ld, c.id, { size });
      expect(data.length).toBe(size);
      expect(meta.total).toBeGreaterThan(size);
    });
  }
});

test.describe('E7 holders — search (q)', () => {
  // One-character searches are ignored by this API (pack N10: q=% returned every holder), so every
  // term here has 2+ characters. Search matching on name / email / designation is not in the AC (G12),
  // so API-87 / 88 / 90 record the outcome and only check what is certain: a clean 200, never a 5xx.
  // Each term is built from a real holder's name, so a wildcard WOULD match that holder.
  for (const [id, label, build] of [
    ['API-87', '%', (n: string) => `${n.slice(0, 2)}%${n.slice(-2)}`],
    ['API-88', '_', (n: string) => `${n[0]}_${n[2]}`],
    ['API-90', 'backslash', (n: string) => `${n.slice(0, 2)}\\`],
  ] as const) {
    test(`${id} search with "${label}" inside a term never causes a server error (rows recorded for G12)`, async ({ ld }, testInfo) => {
      const c = await target(ld);
      const sample = (await listHolders(ld, c.id)).data.find((h) => h.user.fullName.length >= 4);
      test.skip(!sample, 'Needs a holder with a name of 4+ characters');
      const q = build(sample!.user.fullName);
      const res = await probeHolders(testInfo, `q=${label} term`, ld, c.id, { q });
      expect(res.status()).toBe(200);
      const { data, meta } = await res.json();
      note(testInfo, 'G12 rows', `${label} term returned ${data.length} (total ${meta.total}); the sample holder ${data.some((h: { user: { id: number } }) => h.user.id === sample!.user.id) ? 'is' : 'is not'} in it`);
    });
  }

  test('API-89 a term with a single quote returns exactly the holders that contain it', async ({ ld }, testInfo) => {
    const c = await target(ld);
    const all = await allHolders(ld, c.id);
    const q = "zq'"; // 3 characters: one-character searches are ignored (N10)
    // Independent source: the unfiltered list. Which fields search covers is unknown (G12), so skip if any could match.
    const couldMatch = all.some((h) => `${h.user.fullName} ${h.user.email} ${h.user.designation}`.toLowerCase().includes(q));
    test.skip(couldMatch, 'A holder on this certification contains the term: expected rows unknown');
    const res = await probeHolders(testInfo, `q=${q}`, ld, c.id, { q });
    expect(res.status()).toBe(200);
    expect((await res.json()).data).toEqual([]);
  });

  test('API-91 script in q is blocked, or matches nothing', async ({ ld }, testInfo) => {
    const c = await target(ld);
    const res = await probeHolders(testInfo, 'script in q', ld, c.id, { q: '<script>alert(1)</script>' });
    // A firewall block is recorded as a block, not as a pass of the list check (pack row API-91).
    test.skip(blockedAtEdge(res), 'Blocked by the firewall (HTML 403) before reaching the app (N7)');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    expect((await res.json()).data).toEqual([]);
  });

  test('API-92 a search of 1,000 characters never causes a server error (G12)', async ({ ld }, testInfo) => {
    const c = await target(ld);
    await probeHolders(testInfo, 'q of 1000 chars', ld, c.id, { q: 'A'.repeat(1000) });
  });
});

test.describe('E7 holders — filters, recorded until G11 / A6 are answered', () => {
  test('API-100 two designations at once (OR or AND recorded for G11)', async ({ ld }, testInfo) => {
    const c = await target(ld);
    const all = await allHolders(ld, c.id);
    const names = [...new Set(all.map((h) => h.user.designation))].slice(0, 2);
    test.skip(names.length < 2, 'Needs holders with two different designations');
    const list = await listDesignations(ld);
    test.skip(names.some((n) => !list.some((d) => d.name === n)), 'A holder designation is not in the designations list');
    // Every id that carries one of the two names (names are not unique among the designations).
    const ids = names.flatMap((n) => list.filter((d) => d.name === n).map((d) => d.id));
    const found = holderIds(await allHolders(ld, c.id, { designationIds: ids.join(',') }));
    const either = holderIds(all.filter((h) => names.includes(h.user.designation)));
    // True under both readings of G11: nobody outside the two designations comes back.
    for (const id of found) expect(either, `holder ${id} has one of the two designations`).toContain(id);
    // OR returns everyone with either designation, AND (nobody has two) returns no one. Anything else is wrong.
    const reading = found.length === either.length ? 'OR' : found.length === 0 ? 'AND' : 'neither';
    note(testInfo, 'G11 two designations', `${reading}: ${found.length} returned, ${either.length} hold either designation`);
    expect(reading, `${found.length} returned of ${either.length} that hold either designation`).not.toBe('neither');
  });

  test('API-101 Mandatory and Recommended together (OR or AND recorded for G11, values for A6)', async ({ ld }, testInfo) => {
    const c = await target(ld);
    const sets = [['MANDATORY'], ['RECOMMENDED'], ['SELF'], ['MANDATORY', 'RECOMMENDED'], ['MANDATORY', 'SELF']];
    for (const set of sets) {
      const requirementTypes = set.join(',');
      const res = await probeHolders(testInfo, `requirementTypes=${requirementTypes}`, ld, c.id, { requirementTypes });
      if (res.status() !== 200) {
        // A value the API doesn't accept is an answer for A6, not a failure: recorded, not asserted.
        note(testInfo, `requirementTypes=${requirementTypes}`, `HTTP ${res.status()}`);
        continue;
      }
      const { data, meta } = (await res.json()) as { data: Holder[]; meta: HoldersMeta };
      // Holds under OR and under AND: no holder of another requirement type comes back.
      for (const h of data) expect(set, `a holder with requirement ${h.requirementType} came back for ${requirementTypes}`).toContain(h.requirementType);
      note(testInfo, `requirementTypes=${requirementTypes}`, `total ${meta.total} of ${c.holders}`);
    }
  });

});

test.describe('E7 holders — seed dataset H only (SEED_H=1)', () => {
  test.skip(!SEED_H, 'Needs seed dataset H from the VGU-13150 matrix (D3)');

  const certH = async (ld: Parameters<typeof requireCertificationByName>[0]) => requireCertificationByName(ld, 'Cert H');

  test('API-82 pages of 20 hold 95 different holders, none repeated, none missing', async ({ ld }) => {
    const c = await certH(ld);
    const seen: number[] = [];
    for (let page = 1; page <= 5; page++) seen.push(...(await listHolders(ld, c.id, { page, size: 20 })).data.map((h) => h.user.id));
    expect(new Set(seen).size, 'no holder on two pages').toBe(seen.length);
    expect(seen.length).toBe(95);
    expect(holderIds(await allHolders(ld, c.id))).toEqual(seen.sort((a, b) => a - b));
  });

  test('API-83 search "Holder 042" finds exactly Holder 042', async ({ ld }) => {
    const { data } = await listHolders(ld, (await certH(ld)).id, { q: 'Holder 042' });
    expect(data.map((h) => h.user.fullName)).toEqual(['Holder 042']);
  });

  test('API-84 search "Holder 04" finds Holder 040 – Holder 049', async ({ ld }) => {
    const { data } = await listHolders(ld, (await certH(ld)).id, { q: 'Holder 04' });
    expect(data.map((h) => h.user.fullName).sort()).toEqual(Array.from({ length: 10 }, (_, i) => `Holder 04${i}`));
  });

  test('API-85 search "Desig-B" finds 32 holders, all Desig-B', async ({ ld }) => {
    const { data, meta } = await listHolders(ld, (await certH(ld)).id, { q: 'Desig-B' });
    expect(meta.total).toBe(32);
    data.forEach((h) => expect(h.user.designation).toBe('Desig-B'));
  });

  test('API-86 search is case-insensitive', async ({ ld }) => {
    const c = await certH(ld);
    const lower = await listHolders(ld, c.id, { q: 'holder 042' });
    const upper = await listHolders(ld, c.id, { q: 'HOLDER 042' });
    expect(holderIds(lower.data)).toEqual(holderIds(upper.data));
    expect(lower.data.map((h) => h.user.fullName)).toEqual(['Holder 042']);
  });

  test('API-93 Area-1 holds 50 holders', async ({ ld }) => {
    const c = await certH(ld);
    const area = await requireIdByName(await listDesignationAreas(ld), 'Area-1');
    const { meta } = await listHolders(ld, c.id, { areaIds: area });
    expect(meta.total).toBe(50);
    // Area is not a field of the row: every holder must be one of Holder 001 – 050 (matrix C1).
    const rows = await allHolders(ld, c.id, { areaIds: area });
    rows.forEach((h) => expect(Number(h.user.fullName.replace('Holder ', ''))).toBeLessThanOrEqual(50));
  });

  test('API-94 Area-2 holds 45 holders', async ({ ld }) => {
    const c = await certH(ld);
    const area = await requireIdByName(await listDesignationAreas(ld), 'Area-2');
    const rows = await allHolders(ld, c.id, { areaIds: area });
    expect(rows.length).toBe(45);
    rows.forEach((h) => expect(Number(h.user.fullName.replace('Holder ', ''))).toBeGreaterThan(50));
  });

  // Mandatory = odd holder numbers, Recommended = even (matrix). The API value for Recommended is
  // unconfirmed (pack A6): "RECOMMENDED" is the working assumption (SELF is the UI's "Self").
  test('API-95 Mandatory holds 48 holders, all odd-numbered', async ({ ld }) => {
    const rows = await allHolders(ld, (await certH(ld)).id, { requirementTypes: 'MANDATORY' });
    expect(rows.length).toBe(48);
    rows.forEach((h) => expect(Number(h.user.fullName.replace('Holder ', '')) % 2).toBe(1));
  });

  test('API-96 Recommended holds 47 holders, all even-numbered (value RECOMMENDED assumed, A6)', async ({ ld }) => {
    const rows = await allHolders(ld, (await certH(ld)).id, { requirementTypes: 'RECOMMENDED' });
    expect(rows.length).toBe(47);
    rows.forEach((h) => expect(Number(h.user.fullName.replace('Holder ', '')) % 2).toBe(0));
  });

  test('API-97 Desig-A and Mandatory combine with AND: 16 holders', async ({ ld }) => {
    const c = await certH(ld);
    const desig = await requireIdByName(await listDesignations(ld), 'Desig-A');
    const rows = await allHolders(ld, c.id, { designationIds: desig, requirementTypes: 'MANDATORY' });
    expect(rows.length).toBe(16);
    rows.forEach((h) => expect(h.user.designation).toBe('Desig-A'));
  });

  test('API-98 Desig-A holds 32 holders', async ({ ld }) => {
    const c = await certH(ld);
    const desig = await requireIdByName(await listDesignations(ld), 'Desig-A');
    const rows = await allHolders(ld, c.id, { designationIds: desig });
    expect(rows.length).toBe(32);
    rows.forEach((h) => expect(h.user.designation).toBe('Desig-A'));
  });

  test('API-99 card counts of Cert H (Certified includes Expiring Soon, G15)', async ({ ld }) => {
    const { meta } = await listHolders(ld, (await certH(ld)).id);
    // Expiring Soon threshold unconfirmed (G1): counts hold under T = 30 days.
    expect(meta.counts).toEqual({ all: 95, certified: 45, inProgress: 25, expiringSoon: 15, overdue: 15, expired: 10 });
  });
});

test.fixme('API-103 each date boundary gives its status (blocked by G1, D1)', async () => {
  // C5 – C11 of seed dataset H, one holder each (matrix TD-81 – TD-87). The Expiring Soon threshold (G1)
  // and the timezone (D1) decide the expected status; the capture suggests a threshold far above 30 days.
});
