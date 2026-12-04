/**
 * Traceability check: API test pack ↔ test-data matrices ↔ automated API tests.   Run: pnpm trace
 *
 * The link lives in one place: each API test's Source column in the pack (e.g. API-29 · "VGU-13152 TD-15").
 * Checks:
 *  0. Pack names:    VGU-{ticket}-{feature-name}-api-test-pack.md.                                   ← error
 *     Unique IDs:    each API-nn / DB-nn row appears once across all packs.                          ← error
 *  1. Pack → matrix: every row a Source names exists in that matrix (catches deleted or renumbered rows).  ← error
 *  2. Pack → code:   every API-nn / DB-nn in the pack appears in tests/api-test/ or tests/db-test/ (test or fixme). ← warning
 *  3. Code → pack:   every API-nn / DB-nn used in tests/api-test/ or tests/db-test/ exists in the pack.            ← error
 *
 * Not checked: a changed value inside a matrix row. (Planned: read changed rows from git once the
 * matrices are committed.)
 *
 * "VGU-13149 TD-nn" = row TD-nn of test-data/VGU-13149-test-data-matrix.md.
 * Reads Markdown and TypeScript files only — no network.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
/** Folders by document type (Naming Conventions → Files, in CLAUDE.md). */
const MATRIX_DIR = path.join(ROOT, 'test-data');
const PACK_DIR = path.join(ROOT, 'api-test-packs');
const errors: string[] = [];
const warnings: string[] = [];

/** A matrix or pack anywhere else would be skipped silently, so report it. */
for (const dir of ['test-cases', 'db-schema', 'test-data', 'api-test-packs']) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs)) {
    if (f.endsWith('-test-data-matrix.md') && dir !== 'test-data') errors.push(`${dir}/${f}: test-data matrices belong in test-data/`);
    if (f.endsWith('-api-test-pack.md') && dir !== 'api-test-packs') errors.push(`${dir}/${f}: API test packs belong in api-test-packs/`);
  }
}

const read = (f: string) => fs.readFileSync(f, 'utf8');
const cells = (line: string) => line.split('|').slice(1, -1).map((s) => s.trim());
const pad = (n: number) => `TD-${String(n).padStart(2, '0')}`;

/** "VGU-13149 TD-12 – TD-14, TD-66" → [["VGU-13149","TD-12"], …, ["VGU-13149","TD-66"]] */
function sourceRefs(source: string): [string, string][] {
  const out: [string, string][] = [];
  for (const m of source.matchAll(/(VGU-\d+) ((?:TD-\d+(?:\s*[–-]\s*TD-\d+)?(?:\s*,\s*)?)+)/g)) {
    for (const part of m[2].split(',')) {
      const r = part.match(/TD-(\d+)(?:\s*[–-]\s*TD-(\d+))?/);
      if (!r) continue;
      for (let i = +r[1]; i <= +(r[2] ?? r[1]); i++) out.push([m[1], pad(i)]);
    }
  }
  return out;
}

/* ---------------------------- Load files ---------------------------- */
const matrices = new Map<string, { name: string; rows: Set<string> }>();
for (const f of fs.readdirSync(MATRIX_DIR).filter((f) => /^VGU-\d+-test-data-matrix\.md$/.test(f))) {
  const rows = new Set([...read(path.join(MATRIX_DIR, f)).matchAll(/^\| (TD-\d+) \|/gm)].map((m) => m[1]));
  matrices.set(f.match(/^(VGU-\d+)/)![1], { name: f, rows });
}

const packTests = new Map<string, { pack: string; refs: [string, string][] }>();
const packDbIds = new Set<string>();
/** Where each API-nn / DB-nn row was found ("pack.md:line"), to catch the same ID defined twice. */
const definedAt = new Map<string, string[]>();
for (const f of fs.readdirSync(PACK_DIR).filter((f) => /-api-test-pack\.md$/.test(f))) {
  // Naming Conventions in CLAUDE.md: VGU-{ticket}-{feature-name}-api-test-pack.md
  if (!/^VGU-\d+-[a-z0-9]+(?:-[a-z0-9]+)*-api-test-pack\.md$/.test(f)) {
    errors.push(`${f}: name must be VGU-{ticket}-{feature-name}-api-test-pack.md (kebab-case feature name)`);
  }
  read(path.join(PACK_DIR, f)).split('\n').forEach((line, i) => {
    const id = line.match(/^\| ((?:API|DB)-\d+) \|/)?.[1];
    if (!id) return;
    definedAt.set(id, [...(definedAt.get(id) ?? []), `${f}:${i + 1}`]);
    if (id.startsWith('API-')) {
      if (!packTests.has(id)) packTests.set(id, { pack: f, refs: sourceRefs(cells(line)[2] ?? '') });
    } else packDbIds.add(id);
  });
}

/* --------------------- 0. Each ID is defined once -------------------- */
// IDs are global across all packs: a test name like "API-01 …" must point at exactly one row.
for (const [id, where] of definedAt) {
  if (where.length > 1) errors.push(`${id} is defined ${where.length} times (${where.join(', ')}) — test IDs must be unique across all API test packs`);
}

/* ------------------------- 1. Pack → matrix ------------------------- */
for (const [id, { pack, refs }] of packTests) {
  for (const [ticket, td] of refs) {
    const mx = matrices.get(ticket);
    if (!mx) errors.push(`${pack} ${id}: Source "${ticket} ${td}" — no test-data matrix for ${ticket}`);
    else if (!mx.rows.has(td)) errors.push(`${pack} ${id}: Source "${ticket} ${td}" — ${mx.name} has no row ${td} (deleted or renumbered?)`);
  }
}

/* ----------------------- 2 + 3. Pack ↔ code ------------------------- */
const codeText = ['tests/api-test', 'tests/db-test', 'utils']
  .map((d) => path.join(ROOT, d))
  .filter((dir) => fs.existsSync(dir))
  .flatMap((dir) => fs.readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('.ts')).map((f) => read(path.join(dir, String(f)))))
  .join('\n');
const inCode = new Set([...codeText.matchAll(/\b((?:API|DB)-\d+)[a-z]?\b/g)].map((m) => m[1]));
for (const id of [...packTests.keys(), ...packDbIds]) {
  if (!inCode.has(id)) warnings.push(`${id} is in the API test pack but not in tests/api-test/ or tests/db-test/ (not automated, not even fixme)`);
}
for (const id of inCode) {
  if (!packTests.has(id) && !packDbIds.has(id)) errors.push(`tests/api-test/ or tests/db-test/ uses ${id}, which isn't in any API test pack`);
}

/* ------------------------------ Output ------------------------------ */
for (const w of warnings) console.log(`WARN   ${w}`);
for (const e of errors) console.log(`ERROR  ${e}`);
console.log(
  `\nTraceability: ${packTests.size} API tests, ${packDbIds.size} DB tests, ${matrices.size} matrices — ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length ? 1 : 0);
