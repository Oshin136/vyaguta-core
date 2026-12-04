import type { Locator, Page } from '@playwright/test';
import { Header } from '../../header';

/** The Learning & Development > Certifications list. Locators confirmed in the real page (2026-12-03). */
export class CertificationsPage {
  readonly page: Page;
  readonly header: Header;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.heading = page.getByRole('heading', { name: 'Certifications', level: 3 });
  }

  certificationCell(name: string) {
    return this.page.getByRole('cell', { name, exact: true });
  }

  async goto() {
    await this.page.goto('/learning-development');
  }

  async openCertification(name: string) {
    await this.certificationCell(name).click();
  }
}
