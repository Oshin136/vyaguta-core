/**
 * E5 — POST /api/core/certifications (VGU-13151), checked in the database.
 * IDs match the API test pack §8 (DB-nn).
 *
 * Flow: read every tag from the database first (TAGS_BEFORE), create a certification with an existing
 * tag and a new custom tag, then check the stored certification, its tag links, and that the custom
 * tag joined the tag list — in the `tags` table and in E6.
 *
 * ⚠ Creates a certification and a tag on QA that can't be deleted. Runs only with API_WRITE=1 and
 * DB_CHECKS=1. The database is only read.
 */
import {
  test, expect, WRITE_ENABLED, WRITE_SKIP_REASON, TEST_NAME_PREFIX, recordStatus,
  listIssuers, listTags, certificationBody, createCertification, createdCertificationOf, createdSummary,
} from '../../../../utils/api/api';
import { uniqueName } from '../../../../utils/api/test-data';
import { DB_CHECKS, DB_SKIP_REASON } from '../../../../utils/db/db';
import { allTagsInDb, tagsNamed, certificationRow, certificationTagLinks, type TagRow } from '../../../../utils/db/db-queries';

test.describe('E5 create certification — database', () => {
  test.skip(!WRITE_ENABLED, WRITE_SKIP_REASON);
  test.skip(!DB_CHECKS, DB_SKIP_REASON);

  /** Every tag in the database before this file creates anything. Read once, never changed. */
  let TAGS_BEFORE: readonly TagRow[];

  test.beforeAll(async () => {
    TAGS_BEFORE = Object.freeze(await allTagsInDb());
    expect(TAGS_BEFORE.length, 'at least one tag exists').toBeGreaterThan(0);
  });

  test.afterAll(() => {
    // There is no delete endpoint, so nothing is cleaned up.
    console.warn(createdSummary());
  });

  test('DB-01 certification with an existing and a custom tag is stored correctly; the custom tag joins the tag list', async ({ ld }, testInfo) => {
    const issuer = (await listIssuers(ld))[0];
    const existingTag = TAGS_BEFORE.find((t) => !t.name.startsWith(TEST_NAME_PREFIX)) ?? TAGS_BEFORE[0];
    const customTag = uniqueName('API Test Tag');
    expect(TAGS_BEFORE.some((t) => t.name.toLowerCase() === customTag.toLowerCase()), 'custom tag is new').toBe(false);

    const data = certificationBody(issuer, existingTag, { tags: [existingTag.name, customTag] });
    const res = await createCertification(ld, data);
    recordStatus(testInfo, 'create', res);
    expect(res.status()).toBe(201);
    const created = await createdCertificationOf(res);

    // 1. The certification row holds exactly what was sent.
    const row = await certificationRow(created.id);
    expect(row, 'certification row exists').toBeDefined();
    expect(row).toMatchObject({ name: data.name, issuerId: issuer.id, validityDuration: 36, isActive: true });
    expect(row!.createdBy, 'created_by is recorded').not.toBeNull();

    // 2. One link per tag; the existing tag is reused, not copied.
    const links = await certificationTagLinks(created.id);
    expect(links.map((l) => l.name).sort()).toEqual([existingTag.name, customTag].sort());
    expect(links.find((l) => l.name === existingTag.name)?.id, 'existing tag reused').toBe(existingTag.id);
    expect(await tagsNamed(existingTag.name), 'existing tag not duplicated').toHaveLength(1);

    // 3. The custom tag is a new row in `tags`, with the ID the API returned.
    const customRows = await tagsNamed(customTag);
    expect(customRows, 'custom tag stored once').toHaveLength(1);
    const customId = customRows[0].id;
    expect(TAGS_BEFORE.some((t) => t.id === customId), 'custom tag is a new row').toBe(false);
    expect(created.tags.find((t) => t.name === customTag)?.id, 'API returned the stored ID').toBe(customId);

    // 4. The tag list grew by the custom tag, and every earlier tag is unchanged.
    const tagsAfter = await allTagsInDb();
    expect(tagsAfter, 'earlier tags unchanged').toEqual(expect.arrayContaining([...TAGS_BEFORE]));
    expect(tagsAfter).toContainEqual({ id: customId, name: customTag });
    expect((await listTags(ld)).find((t) => t.name === customTag)?.id, 'E6 lists the custom tag').toBe(customId);
  });
});
