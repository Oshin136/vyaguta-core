import path from 'node:path';
import { request, type APIRequestContext, type APIResponse, type TestInfo } from '@playwright/test';

/**
 * Access tokens for the API tests.
 *
 * QA auth endpoints:
 * - `GET /api/auth/authorize?clientId=lms&token=<role token>` → access token + refresh token.
 *   The role token is the long-lived token the team keeps per role (Postman: {{super_admin_token}}).
 * - `POST /api/auth/token` with `{ clientId: "lms", refreshToken }` → `{ accessToken }`.
 *   (Same call the QA frontend makes on a 401; read from its bundle, 2026-11-30.)
 * - API calls send `Authorization: Bearer <accessToken>`.
 *
 * What this module does, per role:
 * - First request of the run: gets a NEW token pair from /authorize (or, without a role token,
 *   a new access token from VYAGUTA_REFRESH_<ROLE>). Old access tokens are never reused.
 * - Before each request: refreshes if the access token expires within REFRESH_MARGIN_S.
 * - On a 401: refreshes once and retries the request once.
 * - Refresh uses /token with the refresh token; if that fails, /authorize again (when a role
 *   token is set), so a run never dies just because the refresh token expired.
 *
 * Tokens are never printed.
 */

/**
 * The roles the API tests can sign in as: code name → label. THE ONLY PLACE ROLES ARE LISTED.
 *
 * To add a role, add one line here. Everything else follows from it:
 * - tests get a client with the code name: `async ({ pmt }) => …`
 * - credentials come from VYAGUTA_TOKEN_<CODE> (or _REFRESH_ / _AUTH_ / _COOKIE_) in .env
 * Code names: short, lower-case letters only, never `anon` (that is the not-signed-in client).
 */
export const ROLES = {
  ld: 'L&D',
  sa: 'Super Admin',
  emp: 'Employee',
} as const;

export type Role = keyof typeof ROLES;
export const ROLE_LABEL: Record<Role, string> = ROLES;
export const ROLE_NAMES = Object.keys(ROLES) as Role[];
for (const r of ROLE_NAMES) {
  if ((r as string) === 'anon' || !/^[a-z]+$/.test(r)) throw new Error(`Invalid role code "${r}" in ROLES (auth.ts): use lower-case letters, not "anon".`);
}
/** The browser state UI tests load (tests/ui-test/auth.setup.ts writes it each run). Gitignored with .auth/. */
export const stateFile = (role: Role) => path.join(process.cwd(), '.auth', `${role}.state.json`);

const REFRESH_MARGIN_S = 60;
const CLIENT_ID = process.env.VYAGUTA_AUTH_CLIENT_ID || 'lms';
const authorizePath = () => process.env.VYAGUTA_AUTH_AUTHORIZE_PATH || '/api/auth/authorize';
const tokenPath = () => process.env.VYAGUTA_AUTH_TOKEN_PATH || '/api/auth/token';

/* ------------------------------ Endpoints ------------------------------- */

/** `exp` of a JWT in seconds, or undefined if the token isn't a readable JWT. */
function jwtExpiry(token: string): number | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' ? payload.exp : undefined;
  } catch {
    return undefined;
  }
}
const expiresSoon = (token: string) => {
  const exp = jwtExpiry(token);
  return exp !== undefined && exp - Date.now() / 1000 < REFRESH_MARGIN_S;
};

export class AuthError extends Error {}
interface TokenPair { accessToken: string; refreshToken?: string }

/** Reads tokens from `{ accessToken, refreshToken }`, `{ data: {…} }`, or a redirect's query string. */
async function tokensFrom(res: APIResponse, what: string): Promise<TokenPair> {
  const body = (await res.json().catch(() => ({}))) as Record<string, any>;
  let src: Record<string, unknown> = body?.data && typeof body.data === 'object' ? body.data : body;
  const location = res.headers()['location'];
  if (typeof src?.accessToken !== 'string' && location) {
    const q = new URL(location, 'http://x').searchParams;
    src = { accessToken: q.get('accessToken') ?? undefined, refreshToken: q.get('refreshToken') ?? undefined };
  }
  if (res.status() >= 400 || typeof src?.accessToken !== 'string') {
    throw new AuthError(`${what} failed: HTTP ${res.status()} ${body?.error?.message ?? ''}`.trim());
  }
  return {
    accessToken: src.accessToken as string,
    refreshToken: typeof src.refreshToken === 'string' ? src.refreshToken : undefined,
  };
}

async function withClient<T>(baseURL: string, fn: (ctx: APIRequestContext) => Promise<T>): Promise<T> {
  const ctx = await request.newContext({ baseURL });
  try {
    return await fn(ctx);
  } finally {
    await ctx.dispose();
  }
}

/** GET /authorize with the role token → a new access token and refresh token. */
function authorize(baseURL: string, roleToken: string) {
  return withClient(baseURL, async (ctx) =>
    tokensFrom(
      await ctx.get(authorizePath(), { params: { clientId: CLIENT_ID, token: roleToken }, maxRedirects: 0 }),
      'Authorize',
    ),
  );
}

/** POST /token with the refresh token → a new access token (and a new refresh token, if rotated). */
function exchangeRefreshToken(baseURL: string, refreshToken: string) {
  return withClient(baseURL, async (ctx) =>
    tokensFrom(await ctx.post(tokenPath(), { data: { clientId: CLIENT_ID, refreshToken } }), 'Refreshing the access token'),
  );
}

/* ------------------------- Per-role token source ------------------------- */

type Source =
  | { kind: 'managed'; roleToken?: string; refreshToken?: string; refreshFrom?: 'env' }
  | { kind: 'static'; headers: Record<string, string> }
  | { kind: 'none'; reason: string };

function sourceFor(role: Role): Source {
  const key = role.toUpperCase();
  const roleToken = process.env[`VYAGUTA_TOKEN_${key}`]?.trim() || undefined;
  if (roleToken) return { kind: 'managed', roleToken };

  const envRefresh = process.env[`VYAGUTA_REFRESH_${key}`]?.trim();
  if (envRefresh) return { kind: 'managed', refreshToken: envRefresh, refreshFrom: 'env' };

  // Fallback: a fixed access token or cookie copied from DevTools. Can't be refreshed.
  const auth = (process.env[`VYAGUTA_AUTH_${key}`] || (role === 'ld' ? process.env.ACCESS_TOKEN : ''))?.trim();
  const cookie = process.env[`VYAGUTA_COOKIE_${key}`]?.trim();
  if (auth || cookie) {
    return {
      kind: 'static',
      headers: {
        ...(auth ? { authorization: /^bearer /i.test(auth) ? auth : `Bearer ${auth}` } : {}),
        ...(cookie ? { cookie } : {}),
      },
    };
  }
  return {
    kind: 'none',
    reason: `No ${ROLE_LABEL[role]} credentials. Set VYAGUTA_TOKEN_${key} in .env.`,
  };
}

/** Keeps one access token per role for the whole run, getting a new one when needed. */
class TokenManager {
  private accessToken?: string;
  private refreshToken?: string;
  private roleToken?: string;
  private refreshFrom?: 'env';
  private inFlight?: Promise<string>;
  private failure?: Error;

  constructor(private role: Role, private baseURL: string, source: Extract<Source, { kind: 'managed' }>) {
    this.roleToken = source.roleToken;
    this.refreshToken = source.refreshToken;
    this.refreshFrom = source.refreshFrom;
  }

  /** The refresh token that goes with the current access token (after `get()`). */
  get currentRefreshToken() {
    return this.refreshToken;
  }

  /** The current token; a new one first if there is none yet or it expires soon. */
  async get(): Promise<string> {
    if (this.accessToken && !expiresSoon(this.accessToken)) return this.accessToken;
    return this.renew();
  }

  /** Gets a new access token. Concurrent callers share one request; a final failure is remembered for the run. */
  renew(): Promise<string> {
    if (this.failure) return Promise.reject(this.failure);
    this.inFlight ??= this.doRenew()
      .catch((e) => {
        const msg = e instanceof Error ? e.message : String(e);
        const key = this.role.toUpperCase();
        const fix = this.roleToken
          ? `Check VYAGUTA_TOKEN_${key} in .env — the role token may have expired.`
          : `The refresh token has probably expired — set VYAGUTA_TOKEN_${key} in .env.`;
        this.failure = new AuthError(`${ROLE_LABEL[this.role]}: ${msg}. ${fix}`);
        throw this.failure;
      })
      .finally(() => (this.inFlight = undefined));
    return this.inFlight;
  }

  private async doRenew(): Promise<string> {
    // First token of the run with a role token: always a brand-new pair from /authorize.
    if (!this.accessToken && this.roleToken) return this.useAuthorize();
    if (this.refreshToken) {
      try {
        const next = await exchangeRefreshToken(this.baseURL, this.refreshToken);
        if (next.refreshToken && next.refreshToken !== this.refreshToken) this.rotate(next);
        return (this.accessToken = next.accessToken);
      } catch (e) {
        if (!this.roleToken) throw e; // nothing else to fall back on
      }
    }
    return this.useAuthorize(); // refresh token expired or missing → authorize again
  }

  private async useAuthorize() {
    const next = await authorize(this.baseURL, this.roleToken!);
    this.refreshToken = next.refreshToken;
    return (this.accessToken = next.accessToken);
  }

  private rotate(next: TokenPair) {
    this.refreshToken = next.refreshToken;
    if (this.refreshFrom === 'env')
      console.warn(`[auth] The ${ROLE_LABEL[this.role]} refresh token was rotated. Update VYAGUTA_REFRESH_${this.role.toUpperCase()} in .env.`);
  }
}

const managers = new Map<Role, TokenManager>();

/**
 * Cookies that put a browser in the signed-in state of `role`, for UI tests (the app keeps its tokens in the
 * `accessToken` and `refreshToken` cookies, the same cookies a real sign-in leaves). Built from the same
 * token source as the API clients, so each run gets a fresh pair and nothing is saved or typed into the sign-in page.
 * Throws an AuthError when the role has only a fixed token or no credentials (a browser needs a managed pair).
 */
export async function browserCookies(role: Role, baseURL: string) {
  const source = sourceFor(role);
  if (source.kind !== 'managed') {
    throw new AuthError(source.kind === 'none' ? source.reason : `${ROLE_LABEL[role]} has only a fixed token: a browser session needs VYAGUTA_TOKEN_${role.toUpperCase()} or VYAGUTA_REFRESH_${role.toUpperCase()}.`);
  }
  let manager = managers.get(role);
  if (!manager) managers.set(role, (manager = new TokenManager(role, baseURL, source)));
  const accessToken = await manager.get();
  const refreshToken = manager.currentRefreshToken;
  const base = { domain: new URL(baseURL).hostname, path: '/', httpOnly: false, secure: baseURL.startsWith('https'), sameSite: 'Lax' as const, expires: -1 };
  return [
    { ...base, name: 'accessToken', value: accessToken },
    ...(refreshToken ? [{ ...base, name: 'refreshToken', value: refreshToken }] : []),
  ];
}

/* ------------------------- Authenticated client ------------------------- */

const METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
type Options = { headers?: Record<string, string> } & Record<string, unknown>;
const hasAuthHeader = (o?: Options) => !!o?.headers && Object.keys(o.headers).some((k) => k.toLowerCase() === 'authorization');

/**
 * An APIRequestContext for a role. Every request carries the current access token, and a 401
 * triggers one renewal and one retry (noted on the test as `auth-refresh`).
 * Calls that set their own Authorization header are sent unchanged.
 */
export async function authedContext(role: Role, baseURL: string, testInfo: TestInfo): Promise<APIRequestContext> {
  const source = sourceFor(role);
  if (source.kind === 'none') testInfo.skip(true, source.reason);
  if (source.kind !== 'managed') {
    return request.newContext({ baseURL, extraHTTPHeaders: source.kind === 'static' ? source.headers : {} });
  }

  let manager = managers.get(role);
  if (!manager) managers.set(role, (manager = new TokenManager(role, baseURL, source)));
  const tm = manager;
  await tm.get(); // first use in this run → new token; fails here with a clear message if auth is broken

  const ctx = await request.newContext({ baseURL });
  return new Proxy(ctx, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== 'function') return value;
      if (typeof prop !== 'string' || !METHODS.has(prop)) return value.bind(target);
      return async (url: unknown, options?: Options): Promise<APIResponse> => {
        const send = (token?: string) =>
          (value as Function).call(target, url, token ? { ...options, headers: { ...options?.headers, authorization: `Bearer ${token}` } } : options);
        if (hasAuthHeader(options)) return send();

        const res: APIResponse = await send(await tm.get());
        if (res.status() !== 401) return res;

        // Token rejected (expired or revoked mid-run): renew once and retry once.
        const fresh = await tm.renew();
        testInfo.annotations.push({ type: 'auth-refresh', description: `${ROLE_LABEL[role]} token renewed after a 401; request retried` });
        return send(fresh);
      };
    },
  });
}
