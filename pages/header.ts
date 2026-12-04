import type { Locator, Page } from '@playwright/test';

/** The main header links, as the user sees them (confirmed on the real page 2026-12-03). */
const MAIN_HEADERS = ['People', 'Teams', 'Attendance', 'JUMP', 'Honor', 'OKR', 'Pulse'] as const;
type MainHeader = (typeof MAIN_HEADERS)[number];

/**
 * The sub headers under each main header. Only People is confirmed so far; add the others
 * here when a test needs them (look at the page first, do not guess).
 */
const SUB_HEADERS = {
  People: ['Leapfroggers', 'Learning & Development'],
} as const satisfies Partial<Record<MainHeader, readonly string[]>>;
type SubHeader<M extends keyof typeof SUB_HEADERS = keyof typeof SUB_HEADERS> = (typeof SUB_HEADERS)[M][number];

/** The shared top of the Vyaguta shell: the main header and, under it, the sub headers of the current main header. */
export class Header {
  readonly page: Page;
  readonly peopleLink: Locator;
  /** Sub header of People. */
  readonly leapfroggersTab: Locator;
  /** Sub header of People that leads to the Certifications list; present for L&D and Super Admin only. */
  readonly learningTab: Locator;

  constructor(page: Page) {
    this.page = page;
    this.peopleLink = this.mainLink('People');
    this.leapfroggersTab = this.subLink('Leapfroggers');
    this.learningTab = this.subLink('Learning & Development');
  }

  /** A main header link by its name. */
  mainLink(name: MainHeader): Locator {
    return this.page.getByRole('link', { name, exact: true });
  }

  /** A sub header link by its name. */
  subLink(name: SubHeader): Locator {
    return this.page.getByRole('link', { name, exact: true });
  }

  async goToMain(name: MainHeader) {
    await this.mainLink(name).click();
  }

  async goToSub(name: SubHeader) {
    await this.subLink(name).click();
  }
}
