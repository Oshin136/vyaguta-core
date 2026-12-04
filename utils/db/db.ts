/**
 * QA database (MySQL) — read-only connection. See "Database Rules" in CLAUDE.md.
 *
 * Every session is opened as READ ONLY, and `select()` refuses anything that isn't a single
 * SELECT / SHOW / DESCRIBE / EXPLAIN. There is no write path, and none may be added.
 *
 * Settings come from .env (gitignored): DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, and
 * VYAGUTA_DB_ENV, which must be exactly "qa".
 */
import mysql from 'mysql2/promise';

/** Tests that read the database run only with DB_CHECKS=1 (needs a machine on the QA network). */
export const DB_CHECKS = process.env.DB_CHECKS === '1';
export const DB_SKIP_REASON = 'Reads the QA database. Run with DB_CHECKS=1 from a machine on the QA network.';

const REQUIRED = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'] as const;

/** Refuses to connect anywhere except QA, and reports missing settings by name only. */
function settings(): mysql.ConnectionOptions {
  if (process.env.VYAGUTA_DB_ENV !== 'qa') {
    throw new Error('VYAGUTA_DB_ENV must be exactly "qa" — refusing to connect');
  }
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`missing in .env: ${missing.join(', ')}`);
  return {
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME!,
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    connectTimeout: 10_000,
    multipleStatements: false,
  };
}

/** A new connection whose session can't write. */
async function connectReadOnly() {
  const conn = await mysql.createConnection(settings());
  await conn.query('SET SESSION TRANSACTION READ ONLY');
  return conn;
}

/* ------------------------------ Read-only guard ------------------------------ */
const ALLOWED_START = /^\s*(SELECT|SHOW|DESCRIBE|DESC|EXPLAIN)\b/i;
const FORBIDDEN = /\b(INSERT|UPDATE|DELETE|REPLACE|ALTER|DROP|TRUNCATE|CREATE|GRANT|REVOKE|RENAME|LOAD|LOAD_FILE|CALL|HANDLER|LOCK|SET|INTO)\b|\bFOR\s+(UPDATE|SHARE)\b/i;

/**
 * Removes comments and blanks out string / quoted-name literals in ONE left-to-right pass, so a quote
 * inside a comment (or a comment marker inside a string) can't hide text from the checks below.
 * Throws on a slash-star-bang or slash-star-plus comment: MySQL runs the text inside the first as SQL.
 */
function stripCommentsAndLiterals(sql: string): string {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    const next = sql[i + 1];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      for (; j < sql.length; j++) {
        if (sql[j] === '\\' && c !== '`') { j++; continue; }
        if (sql[j] === c) {
          if (sql[j + 1] === c) { j++; continue; } // doubled quote inside the literal
          break;
        }
      }
      if (j >= sql.length) throw new Error('read-only guard: unterminated quote');
      out += c === '`' ? '``' : "''";
      i = j + 1;
    } else if (c === '/' && next === '*') {
      if (sql[i + 2] === '!' || sql[i + 2] === '+') throw new Error('read-only guard: executable comments are not allowed');
      const j = sql.indexOf('*/', i + 2);
      if (j === -1) throw new Error('read-only guard: unterminated comment');
      out += ' ';
      i = j + 2;
    } else if (c === '#' || (c === '-' && next === '-' && (i + 2 >= sql.length || /\s/.test(sql[i + 2])))) {
      // MySQL starts a "--" comment only when whitespace follows; "1--1" is arithmetic, so it stays visible to the checks.
      const j = sql.indexOf('\n', i);
      out += ' ';
      i = j === -1 ? sql.length : j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Throws unless `sql` is one read statement. Comments are removed and string literals ignored when checking keywords. */
function assertReadOnly(sql: string) {
  const code = stripCommentsAndLiterals(sql);
  if (!ALLOWED_START.test(code)) throw new Error('read-only guard: only SELECT / SHOW / DESCRIBE / EXPLAIN are allowed');
  if (FORBIDDEN.test(code)) throw new Error('read-only guard: statement contains a write, file or locking keyword');
  if (code.replace(/;\s*$/, '').includes(';')) throw new Error('read-only guard: one statement at a time');
}

/* ---------------------------------- Queries ---------------------------------- */
/**
 * The only way to query the database. Read-only; values go in `params` (`?` placeholders), never
 * pasted into `sql`. Opens and closes its own connection.
 */
export async function select<R extends mysql.RowDataPacket = mysql.RowDataPacket>(sql: string, params: unknown[] = []) {
  assertReadOnly(sql);
  const conn = await connectReadOnly();
  try {
    const [rows] = await conn.query<R[]>(sql, params);
    return rows;
  } finally {
    await conn.end().catch(() => {});
  }
}

interface DbStatus {
  connected: boolean;
  /** Round trip for connect + `SELECT 1`, in milliseconds. */
  ms: number;
  /** Why it failed. Never contains the password. */
  error?: string;
}

/** Checks whether the QA database is reachable with `SELECT 1`. Never throws — the result says what went wrong. */
export async function checkDbConnection(): Promise<DbStatus> {
  const start = Date.now();
  try {
    const rows = await select('SELECT 1 AS ok');
    const ok = Number(rows[0]?.ok) === 1;
    return { connected: ok, ms: Date.now() - start, ...(ok ? {} : { error: 'SELECT 1 returned an unexpected result' }) };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    return { connected: false, ms: Date.now() - start, error: [err.code, err.message].filter(Boolean).join(': ') };
  }
}
