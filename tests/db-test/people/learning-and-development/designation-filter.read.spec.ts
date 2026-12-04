/**
 * VGU-13150 — the Designation filter lists every available designation (AC 4, I10; test case 6.2).
 * ID matches the API test pack §8 (DB-nn).
 *
 * Flow: read every designation from the database, open the Designation filter on a certification's page as L&D,
 * read its options, then compare the two lists by name. QA answer (G20): inactive designations must not show.
 *
 * Reads only: the database is read-only and nothing is created on QA. Runs only with DB_CHECKS=1, from a machine on
 * the QA network (the database), after the `ui-setup` project has saved the L&D sign-in (the `db` project depends on it).
 */
import { test, expect, stateFile } from '../../../ui-test/support/fixtures';
import { onePageCertification } from '../../../../utils/ui/data';
import { DB_CHECKS, DB_SKIP_REASON } from '../../../../utils/db/db';
import { allDesignationsInDb } from '../../../../utils/db/db-queries';

test.describe('Designation filter — database', () => {
  test.skip(!DB_CHECKS, DB_SKIP_REASON);
  test.use({ storageState: stateFile('ld') });

  /** A browser shows repeated spaces as one, so the database name `A  B` appears as `A B`: compare names that way. */
  const shownForm = (name: string) => name.replace(/\s+/g, ' ').trim();

  /** Names with how often each occurs, so duplicate names are compared as well. */
  const countNames = (names: string[]) => {
    const m = new Map<string, number>();
    for (const n of names) m.set(n, (m.get(n) ?? 0) + 1);
    return m;
  };

  test('DB-02 the Designation filter lists exactly the active designations of the database', async ({ certificationDetailPage: detail, ld }, testInfo) => {
    const dbRows = await allDesignationsInDb();
    expect(dbRows.length, 'the database has designations').toBeGreaterThan(0);
    const active = dbRows.filter((r) => r.active).map((r) => shownForm(r.name));
    const inactive = dbRows.filter((r) => !r.active).map((r) => shownForm(r.name));

    const certification = await onePageCertification(ld);
    test.skip(!certification, 'Needs a certification with 3 – 40 holders');
    await detail.goto(certification!.id);
    const options = await detail.getFilterOptions('Designation');

    const shown = countNames(options.map(shownForm));
    const expected = countNames(active);
    const missing = [...expected].filter(([n, c]) => (shown.get(n) ?? 0) < c).map(([n]) => n);
    // Anything beyond the active designations: inactive ones (QA, G20: they must not show) and names not in the table.
    const extra = [...shown].filter(([n, c]) => (expected.get(n) ?? 0) < c).map(([n]) => n);

    testInfo.annotations.push({
      type: 'designations',
      description: `database ${dbRows.length} (${active.length} active, ${inactive.length} inactive); filter ${options.length}`,
    });

    expect(missing, 'active designations in the database that the filter does not list').toEqual([]);
    expect(extra, 'filter options that are not an active designation of the database (inactive or unknown)').toEqual([]);
  });
});
