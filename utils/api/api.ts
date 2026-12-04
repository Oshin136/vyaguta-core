/**
 * Everything the specs use to talk to the API: paths and types, switches, the signed-in clients,
 * and the calls to each endpoint. Checks are in ./assertions.ts, test data in ./test-data.ts.
 * Token handling (fresh access token per run, refresh on expiry / 401) lives in ../../auth/auth.ts (shared with all test types).
 */
import {
  test as base,
  expect,
  request,
  type APIRequestContext,
  type APIResponse,
  type TestInfo,
} from '@playwright/test';
import { authedContext, ROLE_NAMES, type Role } from '../../auth/auth';
import { uniqueName, VALID_LOGO, TEST_NAME_PREFIX, type UploadFile } from './test-data';

/* ------------------- Records created through the API ------------------ */
/** Defined in test-data.ts (where uniqueName enforces it); re-exported so specs can import it from here. */
export { TEST_NAME_PREFIX };

/** Records created through the API, so the run can report them. Nothing is deleted. */
type Kind = 'issuers' | 'certifications' | 'tags';
const created: Record<Kind, number[]> = { issuers: [], certifications: [], tags: [] };

function trackCreated(kind: Kind, id: number) {
  created[kind].push(id);
}

/** Summary of test records this run left on QA (IDs per kind). */
export function createdSummary(): string {
  const parts = (Object.keys(created) as Kind[])
    .filter((k) => created[k].length)
    .map((k) => `${k}: ${created[k].length} (ids ${created[k].join(', ')})`);
  return parts.length ? `Left on QA (nothing deleted) — ${parts.join('; ')}` : 'No test records created.';
}

/* ----------------------- Paths and response types -------------------- */
/** Confirmed from browser captures (API test pack §1). If a path changes, change it here only. */
export const EP = {
  certifications: '/api/core/certifications', // E1 GET, E5 POST
  issuers: '/api/core/certification-issuers', // E2 GET, E3 POST
  tags: '/api/core/certification-tags', // E6 GET
  holders: (certificationId: number) => `/api/core/certifications/${certificationId}/holders`, // E7 GET (VGU-13150)
  designations: '/api/core/designations', // E9 GET
  designationAreas: '/api/core/designation-areas', // E10 GET
} as const;

export interface IssuerRef { id: number; name: string; logoUrl: string | null }
export interface Issuer extends IssuerRef { certificationCount: number }
export interface Tag { id: number; name: string }
export interface Certification {
  id: number;
  name: string;
  isActive: boolean;
  validityDuration: number | null;
  issuer: IssuerRef;
  tags: Tag[];
  holders?: number;
  expiringSoon?: number;
  overdue?: number;
}
interface ListMeta { total: number; size: number; page: number }

/** E7 holder row and meta, as captured (VGU-13150 pack §1). `meta.size` is the rows returned, not the size asked for (N1). */
export interface Holder {
  user: { id: number; fullName: string; email: string; avatarUrl: string | null; designation: string };
  requirementType: string;
  status: string;
  deadlineDate: string | null;
  issuedDate: string | null;
  expiryDate: string | null;
}
interface HolderCounts { all: number; certified: number; inProgress: number; expiringSoon: number; overdue: number; expired: number }
export interface HoldersMeta extends ListMeta { counts: HolderCounts }
interface NamedRef { id: number; name: string }

/* ------------------------------ Switches ----------------------------- */
/** Write tests create records on QA that can't be deleted (no delete endpoint). Off by default. */
export const WRITE_ENABLED = process.env.API_WRITE === '1';
export const WRITE_SKIP_REASON =
  'Creates records on QA that cannot be deleted. Run with API_WRITE=1 only when that is acceptable.';
/** Rows that need seed dataset S from the VGU-13149 matrix. */
export const SEED_S = process.env.SEED_S === '1';
/** Rows that need seed dataset H from the VGU-13150 matrix (certification "Cert H" with 95 holders). */
export const SEED_H = process.env.SEED_H === '1';

/* ------------------------------ Clients ------------------------------ */
async function contextFor(role: Role | 'none', baseURL: string, testInfo: TestInfo) {
  if (role === 'none') return request.newContext({ baseURL });
  return authedContext(role, baseURL, testInfo);
}

/** A client that is created when a test asks for it and disposed after. */
const clientFixture =
  (role: Role | 'none') =>
  async ({ baseURL }: { baseURL?: string }, use: (ctx: APIRequestContext) => Promise<void>, testInfo: TestInfo) => {
    const ctx = await contextFor(role, baseURL!, testInfo);
    await use(ctx);
    await ctx.dispose();
  };

type RoleClients = Record<Role, APIRequestContext> & { anon: APIRequestContext };

/**
 * One API client per role in ROLES (auth/auth.ts), plus `anon` with no session.
 * A test asks for the ones it needs: `async ({ ld, emp }) => …`. New roles appear here automatically.
 */
export const test = base.extend<RoleClients>({
  ...Object.fromEntries(ROLE_NAMES.map((role) => [role, clientFixture(role)])),
  anon: clientFixture('none'),
} as Parameters<typeof base.extend<RoleClients>>[0]);
export { expect };

/* ------------------------- Notes in the report ----------------------- */
/** Records the real status, so assumed codes (API test pack §2) can be replaced after a run. */
export function recordStatus(testInfo: TestInfo, label: string, res: APIResponse) {
  testInfo.annotations.push({ type: 'actual-status', description: `${label}: ${res.status()}` });
}
export function note(testInfo: TestInfo, type: string, description: string) {
  testInfo.annotations.push({ type, description });
}

/* ------------------------------ Issuers ------------------------------ */
export async function listIssuers(ctx: APIRequestContext) {
  const res = await ctx.get(EP.issuers);
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: Issuer[] }).data;
}
export const countIssuers = async (ctx: APIRequestContext) => (await listIssuers(ctx)).length;
export const countIssuersNamed = async (ctx: APIRequestContext, name: string) =>
  (await listIssuers(ctx)).filter((i) => i.name === name).length;

/** The issuer in a 201 response. */
export const createdIssuerOf = async (res: APIResponse) => ((await res.json()) as { data: Issuer }).data;

/** Registers every issuer the API reports as created, so the run can report what it left on QA. */
export async function trackIssuer(res: APIResponse) {
  if (res.status() === 201) trackCreated('issuers', (await createdIssuerOf(res)).id);
  return res;
}

/**
 * Creates an issuer (multipart: name, logo).
 * QA rejects an issuer without a logo ("Image is required", 400 — run 4, 2026-11-30), although
 * VGU-13152 TC 3.5 says the logo is optional. So every create sends a valid logo unless the test
 * passes `null` on purpose (API-27); otherwise name checks would pass only because the logo was missing.
 */
export async function createIssuer(ctx: APIRequestContext, name: string | undefined, logo: UploadFile | null = VALID_LOGO) {
  const multipart: Record<string, string | UploadFile> = {};
  if (name !== undefined) multipart.name = name;
  if (logo) multipart.logo = logo;
  return trackIssuer(await ctx.post(EP.issuers, { multipart }));
}

/* -------------------------------- Tags ------------------------------- */
export async function listTags(ctx: APIRequestContext) {
  const res = await ctx.get(EP.tags);
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: Tag[] }).data;
}

/* --------------------------- Certifications -------------------------- */
type Params = Record<string, string | number>;

export async function listCertifications(ctx: APIRequestContext, params: Params = {}) {
  const res = await ctx.get(EP.certifications, { params: { page: 1, size: 40, ...params } });
  expect(res.status(), `GET certifications ${JSON.stringify(params)}`).toBe(200);
  return (await res.json()) as { data: Certification[]; meta: ListMeta };
}
/** Every certification matching the params, across all pages. */
export async function allCertifications(ctx: APIRequestContext, params: Params = {}) {
  const size = 40;
  const out: Certification[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, meta } = await listCertifications(ctx, { ...params, page, size });
    out.push(...data);
    if (data.length === 0 || out.length >= meta.total) break;
  }
  return out;
}
export const countCertifications = async (ctx: APIRequestContext) => (await allCertifications(ctx)).length;
/** Certifications whose name is exactly `name`. */
export const findCertificationsByName = async (ctx: APIRequestContext, name: string) =>
  (await allCertifications(ctx, { q: name })).filter((c) => c.name === name);
/** The one certification named `name`; fails the test if it doesn't exist (seed data). */
export async function requireCertificationByName(ctx: APIRequestContext, name: string) {
  const found = (await allCertifications(ctx, { q: name })).find((c) => c.name === name);
  expect(found, `seed certification "${name}" exists`).toBeTruthy();
  return found!;
}

/* ------------------------ Holders (E7, VGU-13150) ---------------------- */
export async function listHolders(ctx: APIRequestContext, certificationId: number, params: Params = {}) {
  const res = await ctx.get(EP.holders(certificationId), { params: { page: 1, size: 40, ...params } });
  expect(res.status(), `GET holders of ${certificationId} ${JSON.stringify(params)}`).toBe(200);
  return (await res.json()) as { data: Holder[]; meta: HoldersMeta };
}
/** Every holder matching the params, across all pages. */
export async function allHolders(ctx: APIRequestContext, certificationId: number, params: Params = {}) {
  const out: Holder[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, meta } = await listHolders(ctx, certificationId, { ...params, page, size: 40 });
    out.push(...data);
    if (data.length === 0 || out.length >= meta.total) break;
  }
  return out;
}
export const holderIds = (hs: Holder[]) => hs.map((h) => h.user.id).sort((a, b) => a - b);

const HOLDER_STATUSES = ['certified', 'inProgress', 'expiringSoon', 'overdue', 'expired'];
/**
 * The six card counts worked out from the holders themselves: an independent source for `meta.counts`.
 * The Certified card includes the Expiring Soon holders (QA answer, VGU-13150 G15). An unknown status fails loudly.
 */
export function countsOf(hs: Holder[]): HolderCounts {
  for (const h of hs) if (!HOLDER_STATUSES.includes(h.status)) throw new Error(`Unknown holder status "${h.status}" (user ${h.user.id})`);
  const n = (s: string) => hs.filter((h) => h.status === s).length;
  return { all: hs.length, certified: n('certified') + n('expiringSoon'), inProgress: n('inProgress'), expiringSoon: n('expiringSoon'), overdue: n('overdue'), expired: n('expired') };
}

/** The certification with the most holders on this environment (undefined if there are none). */
export async function certificationWithMostHolders(ctx: APIRequestContext) {
  const withHolders = (await allCertifications(ctx)).filter((c) => (c.holders ?? 0) > 0);
  return withHolders.sort((a, b) => (b.holders ?? 0) - (a.holders ?? 0))[0];
}
/** An id no certification uses. */
export async function unusedCertificationId(ctx: APIRequestContext) {
  const all = await allCertifications(ctx);
  return Math.max(0, ...all.map((c) => c.id)) + 100000;
}

export async function listDesignations(ctx: APIRequestContext) {
  const res = await ctx.get(EP.designations, { params: { size: 1000 } });
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: NamedRef[] }).data;
}
export async function listDesignationAreas(ctx: APIRequestContext) {
  const res = await ctx.get(EP.designationAreas);
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: NamedRef[] }).data;
}
/** The id of the designation or area called `name`; fails the test if it doesn't exist (seed data). */
export async function requireIdByName(list: NamedRef[], name: string) {
  const found = list.find((x) => x.name === name);
  expect(found, `seed "${name}" exists`).toBeTruthy();
  return found!.id;
}

/** Same matching the UI search should do: case-insensitive "contains" on name or any tag. */
export function matchesSearch(c: Certification, q: string) {
  const needle = q.toLowerCase();
  return c.name.toLowerCase().includes(needle) || c.tags.some((t) => t.name.toLowerCase().includes(needle));
}
export const ids = (cs: { id: number }[]) => cs.map((c) => c.id).sort((a, b) => a - b);

/** A valid E5 request body with a unique name; `overrides` replace or (with `undefined`) remove fields. */
export const certificationBody = (
  issuer: Pick<IssuerRef, 'id'>,
  tag: Pick<Tag, 'name'>,
  overrides: Record<string, unknown> = {},
) => ({
  name: uniqueName('API Test Cert'),
  issuerId: issuer.id,
  tags: [tag.name],
  validityDuration: 36,
  ...overrides,
});

/** The certification in a 201 response. */
export const createdCertificationOf = async (res: APIResponse) => ((await res.json()) as { data: Certification }).data;

/** Creates a certification and registers it (and any new "API Test" tags), so the run can report them. */
export async function createCertification(ctx: APIRequestContext, data: Record<string, unknown>) {
  const res = await ctx.post(EP.certifications, { data });
  if (res.status() === 201) {
    const c = await createdCertificationOf(res);
    trackCreated('certifications', c.id);
    for (const t of c.tags) if (t.name.startsWith(TEST_NAME_PREFIX)) trackCreated('tags', t.id);
  }
  return res;
}
