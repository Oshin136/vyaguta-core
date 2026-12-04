/**
 * VGU-13150 certification detail page (holders). Read-only: nothing is created, so no write switch is needed.
 * Test titles use the test-case numbers of test-cases/VGU-13150-certification-detail.md.
 *
 * AI draft, code-reviewed 2026-12-04 and run (pack §7, runs 3 and 7). Locators come from the real page (2026-12-03, L&D and
 * Employee sessions). Expected values come from the API (holders and certification lists), never from the page.
 * Whatever the test cases leave undefined stays "blocked by Gn" (no invented wording).
 */
import { test, expect, stateFile } from '../../support/fixtures';
import { CARD_LABELS } from '../../../../pages';
import { allHolders, countsOf, listHolders } from '../../../../utils/api/api';
import { onePageCertification, pickCertification, displayDate, STATUS_LABEL } from '../../../../utils/ui/data';

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

test.describe('Detail page — access and navigation', () => {
  test('VGU-13150 TC 2.1 a row click opens that certification', async ({ page, certificationsPage: list, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await list.goto();
    await expect(list.heading).toBeVisible();
    await list.openCertification(c!.name);
    await expect(page).toHaveURL(new RegExp(`/learning-development/certifications/${c!.id}$`));
    await expect(detail.title).toHaveText(c!.name);
    await expect(detail.backButton).toBeVisible();
  });

  test('VGU-13150 TC 1.1 L&D sees the holders of the certification', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const { meta } = await listHolders(ld, c!.id);
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(meta.total);
  });

  test('VGU-13150 TC 2.3 Back returns to the Certifications page', async ({ page, certificationsPage: list, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await list.goto();
    await list.openCertification(c!.name);
    await detail.goBack();
    await expect(list.heading).toBeVisible();
    await expect(page).toHaveURL(/\/learning-development$/);
  });

  test('VGU-13150 TC 2.5 L&D opens the detail page by its URL', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await detail.goto(c!.id);
    await expect(detail.title).toHaveText(c!.name);
  });

  test('VGU-13150 TC 1.3a L&D sees the Learning & Development tab', async ({ page, header }) => {
    await page.goto('/leapfroggers');
    await expect(header.leapfroggersTab).toBeVisible(); // the header has loaded
    await expect(header.learningTab).toBeVisible();
  });

  test.fixme('VGU-13150 TC 1.4b Employee sees the refused page defined by QA (blocked by G16: "Oops" or "Access Denied")', async () => {});
  test.fixme('VGU-13150 TC 8.6 unknown certification shows the "Oops" page (blocked by G19: the page showed six zero cards)', async () => {});
});

test.describe('Detail page — summary cards', () => {
  test('VGU-13150 TC 3.2 the six cards show the real counts', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    // Worked out from the holders themselves, not from meta.counts, which is what the cards show.
    const k = countsOf(await allHolders(ld, c!.id));
    await detail.goto(c!.id);
    for (const label of CARD_LABELS) await expect(detail.cardButton(label)).toBeVisible();
    await expect
      .poll(() => detail.getCardCounts())
      .toEqual({ All: k.all, Certified: k.certified, 'In Progress': k.inProgress, 'Expiring Soon': k.expiringSoon, Overdue: k.overdue, Expired: k.expired });
  });

  test('VGU-13150 TC 3.3 the Certified card includes the Expiring Soon holders', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await pickCertification(ld, (m) => m.counts.expiringSoon > 0 && m.total <= 40);
    test.skip(!c, 'Needs a certification with Expiring Soon holders and at most 40 holders');
    const { meta } = await listHolders(ld, c!.id);
    await detail.goto(c!.id);
    await detail.clickCard('Certified');
    await expect(detail.rows).toHaveCount(meta.counts.certified);
    const statuses = await detail.getColumnValues('Status');
    expect(new Set(statuses)).toEqual(new Set(['Certified', 'Expiring Soon'])); // Expired holders are not in Certified (QA answer, G15)
    expect(statuses.filter((s) => s === 'Expiring Soon')).toHaveLength(meta.counts.expiringSoon);
  });

  for (const [id, key] of [['3.4a', 'expiringSoon'], ['3.4b', 'expired'], ['3.4c', 'overdue'], ['3.4d', 'inProgress']] as const) {
    const label = STATUS_LABEL[key];
    test(`VGU-13150 TC ${id} the ${label} card filters the table to ${label}`, async ({ page, certificationDetailPage: detail, ld }) => {
      const c = await pickCertification(ld, (m) => m.counts[key] > 0 && m.total <= 40);
      test.skip(!c, `Needs a certification with ${label} holders and at most 40 holders`);
      const n = (await listHolders(ld, c!.id)).meta.counts[key];
      await detail.goto(c!.id);
      await detail.clickCard(label);
      await expect(detail.cardButton(label)).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => detail.getColumnValues('Status')).toEqual(Array(n).fill(label));
      await expect(detail.showing).toHaveText(`Showing ${n} of ${n}`);
    });
  }

  test('VGU-13150 TC 3.5 a second click keeps the card selected', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await pickCertification(ld, (m) => m.counts.expiringSoon > 0 && m.total <= 40);
    test.skip(!c, 'Needs a certification with Expiring Soon holders');
    const n = (await listHolders(ld, c!.id)).meta.counts.expiringSoon;
    await detail.goto(c!.id);
    await detail.clickCard('Expiring Soon');
    await expect(detail.rows).toHaveCount(n);
    await detail.clickCard('Expiring Soon');
    // Let the page handle the second click (a refetch, a re-render) before looking at the result.
    await detail.nextFrames();
    await expect.poll(() => detail.pendingHolders, 'no holders request still in flight').toBe(0);
    await expect(detail.cardButton('Expiring Soon')).toHaveAttribute('aria-pressed', 'true');
    await expect(detail.rows).toHaveCount(n);
  });

  test('VGU-13150 TC 3.6 the All card returns the full list', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await pickCertification(ld, (m) => m.counts.expired > 0 && m.total <= 40);
    test.skip(!c, 'Needs a certification with Expired holders');
    const { meta } = await listHolders(ld, c!.id);
    await detail.goto(c!.id);
    await detail.clickCard('Expired');
    await expect(detail.rows).toHaveCount(meta.counts.expired);
    await detail.clickCard('All');
    await expect(detail.cardButton('All')).toHaveAttribute('aria-pressed', 'true');
    await expect(detail.rows).toHaveCount(meta.total);
  });

  test('VGU-13150 TC 3.7 the other cards do not change when a card is clicked', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await pickCertification(ld, (m) => m.counts.expiringSoon > 0 && m.total <= 40);
    test.skip(!c, 'Needs a certification with Expiring Soon holders');
    const { meta } = await listHolders(ld, c!.id);
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(meta.total); // loaded
    const before = await detail.getCardCounts();
    await detail.clickCard('Expiring Soon');
    await expect(detail.rows).toHaveCount(meta.counts.expiringSoon);
    expect(await detail.getCardCounts()).toEqual(before);
  });
});

test.describe('Detail page — table', () => {
  test('VGU-13150 TC 4.1 the seven columns are shown', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await detail.goto(c!.id);
    await expect(detail.rows.first()).toBeVisible();
    // G18 answered (QA, 2026-12-04): not a defect; the page has seven columns and Email Address is not one of them.
    await expect(detail.columnHeaders).toHaveText([
      'SN.', 'Name', 'Requirement', 'Status', 'Deadline date', 'Certified Date', 'Expiry Date',
    ]);
  });

  test('VGU-13150 TC 4.6 the rows are the holders of the certification', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const expected = (await allHolders(ld, c!.id)).map((h) => h.user.id);
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(expected.length);
    expect(sorted(await detail.getRowUserIds())).toEqual(sorted(expected)); // order is G9, so compare sorted
  });

  for (const [id, header, field] of [
    ['4.5', 'Certified Date', 'issuedDate'],
    ['4.10', 'Expiry Date', 'expiryDate'],
    ['4.11', 'Deadline date', 'deadlineDate'],
  ] as const) {
    test(`VGU-13150 TC ${id} ${header} shows "Mmm D, YYYY", or "-" when empty (also TC 4.4)`, async ({ page, certificationDetailPage: detail, ld }) => {
      const c = await onePageCertification(ld);
      test.skip(!c, 'Needs a certification with 3 – 40 holders');
      const holders = await allHolders(ld, c!.id);
      await detail.goto(c!.id);
      await expect(detail.rows).toHaveCount(holders.length);
      const ids = await detail.getRowUserIds();
      const shown = await detail.getColumnValues(header);
      const byId = new Map(ids.map((uid, i) => [uid, shown[i]]));
      for (const h of holders) expect(byId.get(h.user.id), `${header} of user ${h.user.id}`).toBe(displayDate(h[field]));
    });
  }
});

test.describe('Detail page — search and filters', () => {
  test('VGU-13150 TC 5.1 searching a full name shows the holders that match it', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    const term = holders[0].user.fullName;
    const expected = holders.filter((h) => `${h.user.fullName} ${h.user.email} ${h.user.designation}`.toLowerCase().includes(term.toLowerCase()));
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(holders.length);
    await detail.search(term);
    await expect.poll(async () => sorted(await detail.getRowUserIds())).toEqual(sorted(expected.map((h) => h.user.id)));
  });

  test('VGU-13150 TC 5.4 search ignores case', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    const term = holders[0].user.fullName.slice(0, 3);
    // The search matches name, email and designation (placeholder text of the search box).
    const expected = sorted(holders.filter((h) => `${h.user.fullName} ${h.user.email} ${h.user.designation}`.toLowerCase().includes(term.toLowerCase())).map((h) => h.user.id));
    test.skip(expected.length === holders.length, 'The 3-letter term matches every holder, so a search that is ignored would also pass');
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(holders.length);
    await detail.search(term.toUpperCase());
    await expect.poll(async () => sorted(await detail.getRowUserIds())).toEqual(expected);
    await detail.search(term.toLowerCase());
    await expect.poll(async () => sorted(await detail.getRowUserIds())).toEqual(expected);
  });

  test('VGU-13150 TC 5.6 clearing the search restores the list', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    await detail.goto(c!.id);
    await detail.search(holders[0].user.fullName);
    await expect.poll(() => detail.rows.count()).toBeLessThan(holders.length);
    await detail.search('');
    await expect(detail.rows).toHaveCount(holders.length);
  });

  test('VGU-13150 TC 5.10 a search with no match shows no data and zero counts', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await detail.goto(c!.id);
    await expect(detail.rows.first()).toBeVisible();
    await detail.search('ZZZ-NoMatch');
    await expect(detail.noData).toBeVisible();
    await expect(detail.showing).toHaveText('Showing 0 of 0');
    await expect.poll(() => detail.getCardCounts()).toEqual({ All: 0, Certified: 0, 'In Progress': 0, 'Expiring Soon': 0, Overdue: 0, Expired: 0 });
  });

  test('VGU-13150 TC 6.12 one Designation shows only its holders', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    const designation = holders[0].user.designation;
    const expected = holders.filter((h) => h.user.designation === designation);
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(holders.length);
    await detail.pickFilterOption('Designation', designation);
    await detail.applyFilter();
    await expect.poll(async () => sorted(await detail.getRowUserIds())).toEqual(sorted(expected.map((h) => h.user.id)));
    await expect(detail.showing).toHaveText(`Showing ${expected.length} of ${expected.length}`);
  });

  test('VGU-13150 TC 6.7 a picked option is not applied until Apply Filter', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    const filteredRequests: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/holders') && r.url().includes('designationIds')) filteredRequests.push(r.url()); });
    await detail.goto(c!.id);
    await expect(detail.rows).toHaveCount(holders.length);
    const countsBefore = await detail.getCardCounts();
    await detail.pickFilterOption('Designation', holders[0].user.designation);
    // Let the page react to the pick before asserting that it did nothing.
    await detail.nextFrames();
    await expect.poll(() => detail.pendingHolders, 'no holders request in flight').toBe(0);
    await expect(detail.rows).toHaveCount(holders.length);
    expect(await detail.getCardCounts(), 'the six counts did not change').toEqual(countsBefore);
    expect(filteredRequests, 'no filtered request before Apply Filter').toEqual([]);
  });

  test('VGU-13150 TC 6.9 Reset clears the search text and the filters', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    const holders = await allHolders(ld, c!.id);
    await detail.goto(c!.id);
    await detail.search('zz');
    await detail.pickFilterOption('Designation', holders[0].user.designation);
    await detail.applyFilter();
    await detail.reset();
    await expect(detail.searchBox).toHaveValue('');
    await expect(detail.filterButton('Designation')).toContainText('All');
    await expect(detail.rows).toHaveCount(holders.length);
  });
});

test.describe('Detail page — errors (the holders request is faked, nothing reaches the server)', () => {
  test('VGU-13150 TC 8.4 when loading the holders fails, no rows are shown and the page does not crash', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await page.route('**/certifications/*/holders*', (r) => r.abort());
    const failed = page.waitForEvent('requestfailed', (r) => r.url().includes('/holders'));
    await detail.goto(c!.id);
    await failed;
    await expect(detail.title).toHaveText(c!.name); // the page itself loaded (a separate request)
    await expect(detail.rows).toHaveCount(0);
    // The message shown is blocked by G8; an uncaught page error fails the test in the fixture.
  });
});

test.describe('Detail page — as Employee', () => {
  test.use({ storageState: stateFile('emp') });

  test('VGU-13150 TC 1.3 Employee does not see the Learning & Development tab', async ({ page, header }) => {
    await page.goto('/leapfroggers');
    await expect(header.leapfroggersTab).toBeVisible(); // the header has loaded
    await expect(header.learningTab).toHaveCount(0);
  });

  test('VGU-13150 TC 1.4 Employee gets no holder data from the direct URL', async ({ page, certificationDetailPage: detail, ld }) => {
    const c = await onePageCertification(ld);
    test.skip(!c, 'Needs a certification with 3 – 40 holders');
    await detail.goto(c!.id);
    // Some refusal page has loaded (it has a level-3 heading); which one is G16.
    await expect(page.getByRole('heading', { level: 3 })).toBeVisible();
    await expect(detail.table).toHaveCount(0);
    await expect(detail.backButton).toHaveCount(0);
    await expect(detail.cardButton('All')).toHaveCount(0);
  });
});
