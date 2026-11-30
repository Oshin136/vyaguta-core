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
import { uniqueName, VALID_LOGO, type UploadFile } from './test-data';

/* ------------------- Records created through the API ------------------ */
/** Test records start with this, so they're easy to spot on QA. */
export const TEST_NAME_PREFIX = 'API Test';

/** Records created through the API, so the run can report them. Nothing is deleted. */
type Kind = 'issuers' | 'certifications' | 'tags';
const created: Record<Kind, number[]> = { issuers: [], certifications: [], tags: [] };

export function trackCreated(kind: Kind, id: number) {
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
export interface ListMeta { total: number; size: number; page: number }

/* ------------------------------ Switches ----------------------------- */
/** Write tests create records on QA that can't be deleted (no delete endpoint). Off by default. */
export const WRITE_ENABLED = process.env.API_WRITE === '1';
export const WRITE_SKIP_REASON =
  'Creates records on QA that cannot be deleted. Run with API_WRITE=1 only when that is acceptable.';
/** Rows that need seed dataset S from the VGU-13149 matrix. */
export const SEED_S = process.env.SEED_S === '1';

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
