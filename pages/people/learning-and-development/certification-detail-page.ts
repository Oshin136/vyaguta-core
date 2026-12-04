import type { Locator, Page } from '@playwright/test';
import { Header } from '../../header';

export const CARD_LABELS = ['All', 'Certified', 'In Progress', 'Expiring Soon', 'Overdue', 'Expired'] as const;
type CardLabel = (typeof CARD_LABELS)[number];
type FilterName = 'Designation' | 'Area' | 'Requirement';

/** The detail page of one certification (holders table). Locators confirmed in the real page (2026-12-03). */
export class CertificationDetailPage {
  readonly page: Page;
  readonly header: Header;
  readonly backButton: Locator;
  readonly title: Locator;
  readonly showing: Locator;
  readonly searchBox: Locator;
  readonly applyFilterButton: Locator;
  readonly resetButton: Locator;
  readonly table: Locator;
  readonly columnHeaders: Locator;
  /** Data rows only: the header row has column headers, not cells. */
  readonly rows: Locator;
  readonly noData: Locator;

  /** Holders requests sent and not yet answered; wait for 0 after an action before asserting that nothing changed. */
  pendingHolders = 0;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.backButton = page.getByRole('button', { name: 'Back' });
    this.title = page.getByRole('heading', { level: 2 });
    this.showing = page.getByText(/^Showing \d+ of \d+$/);
    this.searchBox = page.getByRole('textbox', { name: 'Search by Name, Email, Designation' });
    this.applyFilterButton = page.getByRole('button', { name: 'Apply Filter' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.table = page.getByRole('table', { name: 'Employees' });
    this.columnHeaders = this.table.getByRole('columnheader');
    this.rows = this.table.getByRole('row').filter({ has: page.getByRole('cell') });
    this.noData = page.getByRole('heading', { name: 'No data to show.' });
    const holdersRequest = (url: string) => url.includes('/holders');
    page.on('request', (r) => { if (holdersRequest(r.url())) this.pendingHolders++; });
    page.on('requestfinished', (r) => { if (holdersRequest(r.url())) this.pendingHolders--; });
    page.on('requestfailed', (r) => { if (holdersRequest(r.url())) this.pendingHolders--; });
  }

  cardButton(label: CardLabel) {
    return this.page.getByRole('button', { name: new RegExp(`^\\d+ ${label}$`) });
  }

  filterButton(name: FilterName) {
    return this.page.getByRole('button', { name: new RegExp(`^${name} .*Options$`) });
  }

  filterOption(option: string) {
    return this.page.getByRole('option', { name: option, exact: true });
  }

  async goto(certificationId: number) {
    await this.page.goto(`/learning-development/certifications/${certificationId}`);
  }

  async goBack() {
    await this.backButton.click();
  }

  async clickCard(label: CardLabel) {
    await this.cardButton(label).click();
  }

  async search(text: string) {
    await this.searchBox.fill(text);
  }

  async pickFilterOption(name: FilterName, option: string) {
    await this.filterButton(name).click();
    await this.filterOption(option).click();
  }

  /** Opens a filter and returns the text of every option its list shows, in order. Closes it again. */
  async getFilterOptions(name: FilterName) {
    await this.filterButton(name).click();
    // The list is a listbox; the page-size dropdown ("Show 10") is a separate native select and must not be counted.
    const options = this.page.getByRole('listbox').getByRole('option');
    await options.first().waitFor();
    // The list can keep filling after the first option shows: wait until its length stops changing.
    await this.page.waitForFunction(() => {
      const n = document.querySelectorAll('[role=listbox] [role=option]').length;
      const w = window as unknown as { __prevOptions?: number };
      const stable = n > 0 && n === w.__prevOptions;
      w.__prevOptions = n;
      return stable;
    }, undefined, { polling: 'raf' });
    const texts = (await options.allInnerTexts()).map((t) => t.trim());
    await this.page.keyboard.press('Escape');
    return texts;
  }

  /** Waits for the browser to draw `count` frames, so a click has been handled by the page before the next check. */
  async nextFrames(count = 2) {
    await this.page.evaluate(
      (n) => new Promise<void>((resolve) => { const step = (i: number): void => (i === 0 ? resolve() : void requestAnimationFrame(() => step(i - 1))); step(n); }),
      count,
    );
  }

  async applyFilter() {
    await this.applyFilterButton.click();
  }

  async reset() {
    await this.resetButton.click();
  }

  /** The number on each card, read once. Use inside `expect.poll` so it waits for the data. */
  async getCardCounts() {
    const out: Record<string, number> = {};
    for (const label of CARD_LABELS) out[label] = Number((await this.cardButton(label).innerText()).match(/^\d+/)![0]);
    return out;
  }

  /** Text of every cell of one column, in row order. */
  async getColumnValues(header: string) {
    const index = (await this.columnHeaders.allInnerTexts()).indexOf(header);
    if (index < 0) throw new Error(`No column "${header}"`);
    return this.rows.evaluateAll((rows, i) => rows.map((r) => r.querySelectorAll('td,[role=cell]')[i]?.textContent?.trim() ?? ''), index);
  }

  /** The user id of every row, from the profile link in the Name cell (/leapfroggers/<id>), in row order. */
  async getRowUserIds() {
    const hrefs = await this.rows.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    return hrefs.map((h) => Number(h.split('/').pop()));
  }
}
