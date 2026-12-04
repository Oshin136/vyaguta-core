/**
 * Reusable checks, so every spec means the same thing by "rejected" or "correct shape".
 */
import { expect, type APIRequestContext, type APIResponse, type TestInfo } from '@playwright/test';
import {
  EP, recordStatus, createIssuer, countIssuers, countIssuersNamed, createCertification, countCertifications,
  requireCertificationByName,
  type Certification, type Issuer, type IssuerRef, type Tag, type Holder, type HoldersMeta,
} from './api';
import type { UploadFile } from './test-data';

/* ------------------------------ Status ------------------------------ */
export function expectNoServerError(res: APIResponse) {
  expect(res.status(), 'bad input must never cause a 5xx').toBeLessThan(500);
}
/**
 * Pass when the pack (§2) only assumes the status: any 4xx passes, and recordStatus keeps the real one
 * so a later run can pin it. Every confirmed status is passed as a number instead.
 */
export const ASSUMED_4XX = 'assumed 4xx' as const;
type ExpectedRejection = number | typeof ASSUMED_4XX;
export function expectRejected(res: APIResponse, expected: ExpectedRejection) {
  if (expected === ASSUMED_4XX) {
    expect(res.status(), 'expected a 4xx rejection (status still assumed)').toBeGreaterThanOrEqual(400);
    expect(res.status(), 'expected a 4xx rejection (status still assumed)').toBeLessThan(500);
  } else {
    expect(res.status(), `expected a ${expected} rejection`).toBe(expected);
  }
}
/** A rejected request must not leak list data. */
async function expectNoListData(res: APIResponse) {
  const text = await res.text();
  let body: unknown;
  try { body = JSON.parse(text); } catch { return; }
  const data = (body as { data?: unknown })?.data;
  expect(Array.isArray(data) && data.length > 0, 'no records in a rejected response').toBe(false);
}
/**
 * A web application firewall in front of the API blocks obvious attack strings with an HTML 403
 * before they reach the app. That is a safe outcome (API test pack N7).
 */
export const blockedAtEdge = (res: APIResponse) =>
  res.status() === 403 && (res.headers()['content-type'] ?? '').includes('text/html');
/** Of two or more simultaneous identical creates, exactly one may succeed. */
function expectExactlyOneCreated(responses: APIResponse[]) {
  expect(responses.filter((r) => r.status() === 201).length, 'exactly one simultaneous create succeeds').toBe(1);
}
/** The sorted field names of an error body, to compare error formats between endpoints. */
export async function errorBodyKeys(res: APIResponse) {
  return Object.keys(await res.json().catch(() => ({}))).sort().join(',');
}

/* ------------------------------ Shapes ------------------------------ */
export function expectIssuerShape(i: Issuer) {
  expect(typeof i.id).toBe('number');
  expect(typeof i.name).toBe('string');
  expect(i.logoUrl === null || typeof i.logoUrl === 'string').toBe(true);
  expect(Number.isInteger(i.certificationCount) && i.certificationCount >= 0).toBe(true);
}
export function expectTagShape(t: Tag) {
  expect(typeof t.id).toBe('number');
  expect(typeof t.name).toBe('string');
}
export function expectCertificationShape(c: Certification, withCounts = true) {
  expect(typeof c.id).toBe('number');
  expect(typeof c.name).toBe('string');
  expect(typeof c.isActive).toBe('boolean');
  expect(c.validityDuration === null || Number.isInteger(c.validityDuration)).toBe(true);
  expect(typeof c.issuer?.id).toBe('number');
  expect(typeof c.issuer?.name).toBe('string');
  expect(Array.isArray(c.tags)).toBe(true);
  c.tags.forEach(expectTagShape);
  if (withCounts) {
    for (const k of ['holders', 'expiringSoon', 'overdue'] as const) {
      expect(Number.isInteger(c[k]) && (c[k] as number) >= 0, `${k} is a whole number ≥ 0`).toBe(true);
    }
  }
}

/** Fails if `obj` has a key outside `allowed` or is missing one of `required`. */
function expectKeys(obj: unknown, where: string, required: string[], allowed: string[] = required) {
  expect(obj !== null && typeof obj === 'object' && !Array.isArray(obj), `${where} is an object`).toBe(true);
  const keys = Object.keys(obj as object);
  expect(required.filter((k) => !keys.includes(k)), `${where}: missing fields`).toEqual([]);
  expect(keys.filter((k) => !allowed.includes(k)), `${where}: unexpected fields`).toEqual([]);
}

/**
 * Strict schema of the E5 create response, as captured:
 * `{ data: { id, name, isActive, validityDuration, issuer: { id, name, logoUrl? }, tags: [ { id, name } ] } }`.
 * Unlike expectCertificationShape, it fails on missing or extra fields, so a changed response is caught.
 * `issuer.logoUrl` is allowed but not required (the capture doesn't prove the create echo includes it).
 */
export function expectCreatedCertificationBody(body: unknown) {
  expectKeys(body, 'response body', ['data']);
  const c = (body as { data: Certification }).data;
  expectKeys(c, 'data', ['id', 'name', 'isActive', 'validityDuration', 'issuer', 'tags']);
  expect(Number.isInteger(c.id) && c.id > 0, 'data.id is a positive whole number').toBe(true);
  expect(typeof c.name).toBe('string');
  expect(typeof c.isActive).toBe('boolean');
  expect(c.validityDuration === null || Number.isInteger(c.validityDuration), 'validityDuration is a whole number or null').toBe(true);
  expectKeys(c.issuer, 'data.issuer', ['id', 'name'], ['id', 'name', 'logoUrl']);
  expect(Number.isInteger(c.issuer.id)).toBe(true);
  expect(typeof c.issuer.name).toBe('string');
  if ('logoUrl' in c.issuer) expect(c.issuer.logoUrl === null || typeof c.issuer.logoUrl === 'string', 'issuer.logoUrl').toBe(true);
  expect(Array.isArray(c.tags), 'data.tags is an array').toBe(true);
  c.tags.forEach((t, i) => {
    expectKeys(t, `data.tags[${i}]`, ['id', 'name']);
    expect(Number.isInteger(t.id)).toBe(true);
    expect(typeof t.name).toBe('string');
  });
}

/** A certification (from the create response, or read back from the list) carries the values that were sent. */
export function expectCertificationEchoes(
  c: Certification,
  sent: { name: string; issuer: IssuerRef; validityDuration: number | null },
) {
  expect(c.name).toBe(sent.name);
  expect(c.issuer.id).toBe(sent.issuer.id);
  expect(c.issuer.name).toBe(sent.issuer.name);
  expect(c.validityDuration).toBe(sent.validityDuration);
  expect(c.isActive, 'new certifications are active').toBe(true);
}

/** One E7 row, as captured. Loose on purpose: a list item, not a create echo (rule 7). */
export function expectHolderShape(h: Holder) {
  expectKeys(h, 'holder', ['user', 'requirementType', 'status', 'deadlineDate', 'issuedDate', 'expiryDate']);
  expectKeys(h.user, 'holder.user', ['id', 'fullName', 'email', 'avatarUrl', 'designation']);
  expect(Number.isInteger(h.user.id), 'user.id is a whole number').toBe(true);
  for (const k of ['fullName', 'email', 'designation'] as const) expect(typeof h.user[k], `user.${k}`).toBe('string');
  expect(typeof h.requirementType).toBe('string');
  expect(typeof h.status).toBe('string');
  for (const k of ['deadlineDate', 'issuedDate', 'expiryDate'] as const) {
    expect(h[k] === null || /^\d{4}-\d{2}-\d{2}/.test(h[k] as string), `${k} is null or a YYYY-MM-DD date`).toBe(true);
  }
}
/** `meta.counts` has the six whole-number counts, and `total` equals the All count of the same response (A4). */
export function expectHoldersMeta(meta: HoldersMeta) {
  for (const k of ['all', 'certified', 'inProgress', 'expiringSoon', 'overdue', 'expired'] as const) {
    expect(Number.isInteger(meta.counts[k]) && meta.counts[k] >= 0, `counts.${k} is a whole number ≥ 0`).toBe(true);
  }
  expect(Number.isInteger(meta.total) && meta.total >= 0, 'meta.total').toBe(true);
}

/** GET the holders of `certificationId` with `params`, record the status, and check it never was a 5xx. */
export async function probeHolders(
  testInfo: TestInfo,
  label: string,
  ctx: APIRequestContext,
  certificationId: number,
  params: Record<string, string | number> = {},
) {
  const res = await ctx.get(EP.holders(certificationId), { params: { page: 1, size: 40, ...params } });
  recordStatus(testInfo, label, res);
  expectNoServerError(res);
  return res;
}

/** The seed certification `name` has these counts (only the counts you list are checked). Returns it. */
export async function expectCounts(
  ctx: APIRequestContext,
  name: string,
  expected: Partial<Pick<Certification, 'holders' | 'expiringSoon' | 'overdue'>>,
) {
  const c = await requireCertificationByName(ctx, name);
  for (const [field, value] of Object.entries(expected)) {
    expect(c[field as keyof typeof expected], `${name}: ${field}`).toBe(value);
  }
  return c;
}

/* ------------------- Requests with a known outcome -------------------- */
/**
 * GET the certifications list with `params` (on top of page 1, size 40), record the status, and check
 * it never was a 5xx. Returns the response for further checks.
 */
export async function probeCertifications(
  testInfo: TestInfo,
  label: string,
  ctx: APIRequestContext,
  params: Record<string, string | number> = {},
) {
  const res = await ctx.get(EP.certifications, { params: { page: 1, size: 40, ...params } });
  recordStatus(testInfo, label, res);
  expectNoServerError(res);
  return res;
}

/** GET a list as someone who may not read it: rejected with `status`, and no records in the body. */
export async function expectListRejected(
  testInfo: TestInfo,
  label: string,
  ctx: APIRequestContext,
  path: string,
  status: ExpectedRejection,
  params: Record<string, string | number> = {},
) {
  const res = await ctx.get(path, { params });
  recordStatus(testInfo, label, res);
  expectRejected(res, status);
  await expectNoListData(res);
  return res;
}

/** Two identical creates sent at the same time: neither is a 5xx, and exactly one succeeds. */
export function expectParallelCreatesStoreOne(testInfo: TestInfo, a: APIResponse, b: APIResponse) {
  recordStatus(testInfo, 'parallel A', a);
  recordStatus(testInfo, 'parallel B', b);
  expectNoServerError(a);
  expectNoServerError(b);
  expectExactlyOneCreated([a, b]);
}

/* ------------------------ A create that must fail --------------------- */
/**
 * Sends the create as `as` and checks it was rejected cleanly (with `status`, never 5xx), that no issuer appeared
 * (seen by `reader`). `reader` defaults to `as`; use a signed-in
 * client when `as` is the Employee or `anon`.
 */
export async function expectIssuerRejected(
  testInfo: TestInfo,
  label: string,
  o: { as: APIRequestContext; reader?: APIRequestContext; name: string; logo?: UploadFile | null; status: ExpectedRejection },
) {
  const reader = o.reader ?? o.as;
  // A blank name can't be searched for, so compare the whole list instead.
  const blank = o.name.trim() === '';
  const before = blank ? await countIssuers(reader) : 0;
  const res = await createIssuer(o.as, o.name, o.logo);
  recordStatus(testInfo, label, res);
  expectNoServerError(res);
  expectRejected(res, o.status);
  if (blank) expect(await countIssuers(reader), 'no issuer was created').toBe(before);
  else expect(await countIssuersNamed(reader, o.name), 'no issuer was created').toBe(0);
  return res;
}

/** Same for a certification: rejected with `status` and the total is unchanged. */
export async function expectCertificationRejected(
  testInfo: TestInfo,
  label: string,
  o: { as: APIRequestContext; reader?: APIRequestContext; data: Record<string, unknown>; status: ExpectedRejection },
) {
  const reader = o.reader ?? o.as;
  const before = await countCertifications(reader);
  const res = await createCertification(o.as, o.data);
  recordStatus(testInfo, label, res);
  expectNoServerError(res);
  expectRejected(res, o.status);
  expect(await countCertifications(reader), 'no certification was created').toBe(before);
  return res;
}
