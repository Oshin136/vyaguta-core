/**
 * Expected data for UI tests, read from the API (UI rule 3: never from the page under test).
 */
import type { APIRequestContext } from '@playwright/test';
import { allCertifications, listHolders, type Certification, type HoldersMeta } from '../api/api';

/**
 * The certification (most holders first) for which `accept` is true of its first holders page's meta.
 * Returns undefined when none qualifies, so the test can skip with a reason.
 */
export async function pickCertification(
  ld: APIRequestContext,
  accept: (meta: HoldersMeta, c: Certification) => boolean,
) {
  const sorted = (await allCertifications(ld)).filter((c) => (c.holders ?? 0) > 0).sort((a, b) => (b.holders ?? 0) - (a.holders ?? 0));
  for (const c of sorted) {
    const { meta } = await listHolders(ld, c.id, { size: 1 });
    if (accept(meta, c)) return c;
  }
  return undefined;
}

/** A certification whose holders all fit on one page of 40 (so the table can be compared whole). */
export const onePageCertification = (ld: APIRequestContext) => pickCertification(ld, (m) => m.total >= 3 && m.total <= 40);

/** API status → the text the Status column and the status card show. */
export const STATUS_LABEL = {
  certified: 'Certified',
  inProgress: 'In Progress',
  expiringSoon: 'Expiring Soon',
  overdue: 'Overdue',
  expired: 'Expired',
} as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2025-06-30…" → "Jun 30, 2025" (QA answer: Mmm D, YYYY); null → "-". Uses the date part as sent, no time zone shift. */
export function displayDate(iso: string | null) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
