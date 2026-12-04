/**
 * E5 — POST /api/core/certifications (VGU-13151), JSON: { name, issuerId, tags: [names], validityDuration }.
 * IDs match the API test pack §3.4 (API-nn).
 *
 * ⚠ WRITE TESTS: successful creates leave certifications (and new tags) on QA, and there is no
 * delete endpoint. Skipped unless API_WRITE=1. Every created record is named "API Test …". Created
 * records are NOT deleted — afterAll reports their IDs.
 */
import {
  test, expect, EP, WRITE_ENABLED, WRITE_SKIP_REASON, recordStatus, note,
  listIssuers, listTags, allCertifications, findCertificationsByName,
  certificationBody, createCertification, createdCertificationOf,
  createdSummary, type Issuer, type Tag,
} from '../../../../utils/api/api';
import {
  expectCertificationShape, expectCreatedCertificationBody, expectCertificationEchoes,
  expectNoServerError, expectRejected, expectParallelCreatesStoreOne, errorBodyKeys,
  expectCertificationRejected, ASSUMED_4XX,
} from '../../../../utils/api/assertions';
import { uniqueName } from '../../../../utils/api/test-data';

test.describe('E5 create certification', () => {
  test.skip(!WRITE_ENABLED, WRITE_SKIP_REASON);

  let issuer: Issuer;
  let existingTag: Tag;

  test.beforeEach(async ({ ld }) => {
    issuer = (await listIssuers(ld))[0];
    existingTag = (await listTags(ld))[0];
    expect(issuer, 'at least one issuer exists').toBeTruthy();
    expect(existingTag, 'at least one tag exists').toBeTruthy();
  });

  /** A valid request body for the issuer and tag picked in beforeEach. */
  const body = (overrides: Record<string, unknown> = {}) => certificationBody(issuer, existingTag, overrides);

  test.afterAll(() => {
    // There is no delete endpoint, so nothing is cleaned up.
    console.warn(createdSummary());
  });

  test('API-47 create with an existing and a new tag; stored and listed correctly', async ({ ld }, testInfo) => {
    const newTag = uniqueName('API Test Tag');
    const data = body({ tags: [existingTag.name, newTag] });
    const res = await createCertification(ld, data);
    expect(res.status()).toBe(201);
    expectCreatedCertificationBody(await res.json());
    const created = await createdCertificationOf(res);

    // The response echoes what was sent.
    const sent = { name: data.name as string, issuer, validityDuration: 36 };
    expectCertificationEchoes(created, sent);
    expect(created.tags.map((t) => t.name).sort()).toEqual([existingTag.name, newTag].sort());
    expect(created.tags.find((t) => t.name === existingTag.name)?.id, 'existing tag keeps its ID').toBe(existingTag.id);

    // E6 lists the new tag with the same ID the create returned.
    const newTagId = created.tags.find((t) => t.name === newTag)?.id;
    expect((await listTags(ld)).find((t) => t.name === newTag)?.id, 'new tag is listed with the returned ID').toBe(newTagId);

    // Read back through E1 (no get-by-ID endpoint): exactly one record, matching the input field by field.
    const found = await findCertificationsByName(ld, data.name as string);
    expect(found, 'exactly one certification with that name').toHaveLength(1);
    const [listed] = found;
    expectCertificationShape(listed);
    expect(listed.id).toBe(created.id);
    expectCertificationEchoes(listed, sent);
    const byId = (ts: Tag[]) => ts.map((t) => ({ id: t.id, name: t.name })).sort((a, b) => a.id - b.id);
    expect(byId(listed.tags), 'listed tags match the created ones').toEqual(byId(created.tags));
    expect([listed.holders, listed.expiringSoon, listed.overdue]).toEqual([0, 0, 0]);

  });

  test('API-48 Super Admin can create a certification', async ({ sa }) => {
    const data = body();
    const res = await createCertification(sa, data);
    expect(res.status()).toBe(201);
    expectCreatedCertificationBody(await res.json());
    const created = await createdCertificationOf(res);
    // Read back through E1: exactly one record with that name, the one just created, with the values sent.
    const found = await findCertificationsByName(sa, data.name as string);
    expect(found, 'exactly one certification with that name').toHaveLength(1);
    expect(found[0].id).toBe(created.id);
    expectCertificationEchoes(found[0], { name: data.name as string, issuer, validityDuration: 36 });
  });

  test('API-49 Validity left out or null both mean "no expiration"', async ({ ld }, testInfo) => {
    const { validityDuration: _omit, ...withoutValidity } = body();
    const omitted = await createCertification(ld, withoutValidity);
    const nulled = await createCertification(ld, body({ validityDuration: null }));
    recordStatus(testInfo, 'validity omitted', omitted);
    recordStatus(testInfo, 'validity null', nulled);
    expect(omitted.status()).toBe(201);
    expect(nulled.status()).toBe(201);
    const a = await createdCertificationOf(omitted);
    const b = await createdCertificationOf(nulled);
    note(testInfo, 'no-expiration value', `omitted → ${JSON.stringify(a.validityDuration)}, null → ${JSON.stringify(b.validityDuration)}`);
    expect(a.validityDuration).toBe(b.validityDuration);
  });

  for (const [id, label, override] of [
    ['API-50a', 'empty name', { name: '' }],
    ['API-50b', 'missing name', { name: undefined }],
    ['API-51', 'missing issuerId', { issuerId: undefined }],
    ['API-52a', 'unknown issuerId', { issuerId: 999999 }],
    ['API-52b', 'non-numeric issuerId', { issuerId: 'abc' }],
    ['API-53a', 'no tags (VGU-13149 G21)', { tags: [] }],
    ['API-53b', 'missing tags', { tags: undefined }],
  ] as const) {
    test(`${id} rejected: ${label}`, async ({ ld }, testInfo) => {
      await expectCertificationRejected(testInfo, label, { as: ld, data: body(override as Record<string, unknown>), status: 400 });
    });
  }

  for (const [id, value] of [['API-54a', 0], ['API-54b', -1], ['API-54c', 1.5], ['API-54d', 9999], ['API-54e', '36']] as const) {
    test(`${id} validityDuration ${JSON.stringify(value)} never causes a server error (A2)`, async ({ ld }, testInfo) => {
      const data = body({ validityDuration: value });
      const res = await createCertification(ld, data);
      recordStatus(testInfo, `validity ${JSON.stringify(value)}`, res);
      expectNoServerError(res);
      if (res.status() !== 201) {
        expect(await findCertificationsByName(ld, data.name as string), 'no certification was created').toHaveLength(0);
      }
    });
  }

  test('API-55 duplicate, differently-cased and empty tags', async ({ ld }, testInfo) => {
    const res = await createCertification(ld, body({ tags: [existingTag.name, existingTag.name.toLowerCase(), '', '  '] }));
    recordStatus(testInfo, 'messy tags', res);
    // Duplicates must be merged by the API or rejected — never a 500.
    expectNoServerError(res);
    if (res.status() === 201) {
      const created = await createdCertificationOf(res);
      expect(created.tags.every((t) => t.name.trim() !== ''), 'no empty tags stored').toBe(true);
      note(testInfo, 'stored tags', created.tags.map((t) => t.name).join(' | '));
    }
  });

  test('API-56 duplicate certification name is rejected cleanly', async ({ ld }, testInfo) => {
    const data = body();
    expect((await createCertification(ld, data)).status()).toBe(201);
    const dup = await createCertification(ld, data);
    recordStatus(testInfo, 'duplicate name', dup);
    expectNoServerError(dup);
    expectRejected(dup, 400); // run 5: duplicates are 400, not the 409 first assumed
    expect((await findCertificationsByName(ld, data.name as string)).length).toBe(1);
    const upper = await createCertification(ld, { ...data, name: (data.name as string).toUpperCase() });
    recordStatus(testInfo, 'upper-case duplicate', upper);
    expectNoServerError(upper);
  });

  test('API-57 two simultaneous creates with the same name store one certification', async ({ ld }, testInfo) => {
    const data = body();
    const [a, b] = await Promise.all([createCertification(ld, data), createCertification(ld, data)]);
    expectParallelCreatesStoreOne(testInfo, a, b);
    expect((await findCertificationsByName(ld, data.name as string)).length).toBe(1);
  });

  test('API-58 script in the name and a tag is stored as text', async ({ ld }, testInfo) => {
    const script = `API Test <script>alert('API58')</script> ${Date.now()}`;
    const res = await createCertification(ld, body({ name: script, tags: [script] }));
    recordStatus(testInfo, 'script', res);
    expectNoServerError(res);
    if (res.status() === 201) {
      const created = await createdCertificationOf(res);
      // Read back by ID from the full list: the firewall blocks "<script>" in the search box (N7).
      const listed = (await allCertifications(ld)).find((c) => c.id === created.id);
      expect(listed?.name, 'listed as literal text').toBe(script);
      expect(listed?.tags.map((t) => t.name)).toEqual([script]);
    }
  });

  test('API-59 Employee cannot create a certification', async ({ emp, ld }, testInfo) => {
    await expectCertificationRejected(testInfo, 'employee', { as: emp, reader: ld, data: body(), status: ASSUMED_4XX }); // 403 assumed: not run with the Employee token yet
  });

  test('API-60 no session cannot create a certification', async ({ anon, ld }, testInfo) => {
    await expectCertificationRejected(testInfo, 'no session', { as: anon, reader: ld, data: body(), status: 401 });
  });

  test('API-61 a new certification raises its issuer\'s certificationCount by one', async ({ ld }) => {
    const before = (await listIssuers(ld)).find((i) => i.id === issuer.id)!.certificationCount;
    expect((await createCertification(ld, body())).status()).toBe(201);
    const after = (await listIssuers(ld)).find((i) => i.id === issuer.id)!.certificationCount;
    expect(after).toBe(before + 1);
  });

  test('API-62 error format matches the issuer endpoint (A5)', async ({ ld }, testInfo) => {
    const certErr = await createCertification(ld, body({ name: '' }));
    const issuerErr = await ld.post(EP.issuers, { multipart: { name: '' } });
    const [kc, ki] = [await errorBodyKeys(certErr), await errorBodyKeys(issuerErr)];
    note(testInfo, 'error body keys', `certification: {${kc}} · issuer: {${ki}}`);
    expect(kc).toBe(ki);
  });

  test('API-69 extra fields (id, isActive, holders) are ignored', async ({ ld }, testInfo) => {
    const data = body({ id: 1, isActive: false, holders: 50 });
    const res = await createCertification(ld, data);
    expectNoServerError(res);
    if (res.status() === 201) {
      const [listed] = await findCertificationsByName(ld, data.name as string);
      expect(listed.id).not.toBe(1);
      expect(listed.isActive).toBe(true);
      expect(listed.holders).toBe(0);
    }
  });

  test.fixme('API-70 longest name and tag allowed (needs the limits — VGU-13149 D3)', async () => {});
});
