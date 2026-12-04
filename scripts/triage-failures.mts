/**
 * Failure-triage assistant, stage A (extract).   Run: pnpm triage [path/to/report.json]
 * Design: utilities/failure-triage-design-note.md
 *
 * Reads a Playwright JSON report (default test-results/api-results.json), and for every test that
 * didn't pass as expected: pulls its ID, error, annotations and attachment paths, redacts secrets,
 * matches the signature rules (R8, R1, R2, R4 – R7; no R3), links known defects (DEF-n in api-test-packs/) and gaps
 * (Gn in test-cases/), groups tests with the same cause, and writes test-results/triage-packet.md.
 *
 * Stage B (the AI step) reads only that packet: /triage-failures (.claude/commands/).
 *
 * Safety: no network, no database, writes nothing but the packet (in gitignored test-results/).
 * .env is read only to know which values to redact; its values are never written out.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseEnv } from 'node:util';

const ROOT = process.cwd();
const reportPath = path.resolve(process.argv[2] ?? 'test-results/api-results.json');
const PACKET = path.resolve('test-results/triage-packet.md');
const MAX_ERROR_LINES = 12;

/* ------------------------------ Report types ------------------------------ */
type Annotation = { type: string; description?: string };
type PwError = { message?: string; location?: { file: string; line: number } };
type PwResult = { status: string; retry: number; errors?: PwError[]; error?: PwError; annotations?: Annotation[]; attachments?: { name: string; path?: string }[] };
type PwTest = { projectName: string; expectedStatus: string; status: string; annotations?: Annotation[]; results: PwResult[] };
type PwSpec = { title: string; file: string; line: number; tests: PwTest[] };
type PwSuite = { title: string; file?: string; specs?: PwSpec[]; suites?: PwSuite[] };
type PwReport = { suites: PwSuite[]; stats: { startTime: string; expected: number; unexpected: number; flaky: number; skipped: number }; errors?: PwError[] };

/* ------------------------------- Redaction -------------------------------- */
const envSecrets: [string, string][] = (() => {
  try {
    const env = parseEnv(fs.readFileSync('.env', 'utf8'));
    // Long values only: short ones ("1", "qa") are switches and would redact ordinary text.
    return Object.entries(env).filter(([, v]) => v && v.length >= 8).map(([k, v]) => [k, v as string]);
  } catch {
    return [];
  }
})();
const switchesOn = (() => {
  try {
    const env = parseEnv(fs.readFileSync('.env', 'utf8'));
    return Object.keys(env).filter((k) => /^(API_WRITE|UI_WRITE|DB_CHECKS|SEED_\w+)$/.test(k) && env[k] === '1');
  } catch {
    return [];
  }
})();

const PATTERNS: [RegExp, string][] = [
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/g, 'Bearer [REDACTED]'],
  [/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g, '[REDACTED-JWT]'],
  [/((?:access|refresh)Token|token|cookie|authorization|password)(["']?\s*[:=]\s*["']?)[^\s"';,&]+/gi, '$1$2[REDACTED]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]'],
];

function redact(text: string, counter: { n: number }): string {
  let out = text;
  for (const [name, value] of envSecrets) {
    if (out.includes(value)) {
      counter.n += out.split(value).length - 1;
      out = out.split(value).join(`[${name}]`);
    }
  }
  for (const [re, by] of PATTERNS) {
    out = out.replace(re, (...m) => {
      counter.n++;
      return by.replace(/\$(\d)/g, (_, i) => m[+i] ?? '');
    });
  }
  return out;
}
const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

/* ---------------------------- Known issues -------------------------------- */
type Defect = { id: string; tests: string[]; expected: string; actual: string; source: string };
type Gap = { id: string; ticket: string; tcs: string[]; status: string; question: string; source: string };

const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function loadDefects(): Defect[] {
  const dir = path.join(ROOT, 'api-test-packs');
  if (!fs.existsSync(dir)) return [];
  const out: Defect[] = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('-api-test-pack.md'))) {
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      if (!/^\|\s*DEF-\d+\s*\|/.test(line)) continue;
      const c = cells(line);
      out.push({ id: c[0], tests: c[1].match(/\b(?:API|DB)-\d+\b/g) ?? [], expected: c[3] ?? '', actual: c[4] ?? '', source: `api-test-packs/${f}` });
    }
  }
  return out;
}

/** "4.1 – 4.3, 6.2" → ["4.1","4.2","4.3","6.2"]. Returns null if the cell isn't a TC list. */
function tcList(cell: string): string[] | null {
  const s = cell.replace(/\(.*?\)/g, '').trim();
  if (!/^\d+\.\d+[a-z]?(\s*(,|–|-|and)\s*\d+\.\d+[a-z]?)*$/.test(s)) return null;
  const out: string[] = [];
  for (const part of s.split(/\s*,\s*|\s+and\s+/)) {
    const r = part.match(/^(\d+)\.(\d+)\s*[–-]\s*(\d+)\.(\d+)$/);
    if (r && r[1] === r[3]) for (let i = +r[2]; i <= +r[4]; i++) out.push(`${r[1]}.${i}`);
    else out.push(part.trim());
  }
  return out;
}

function loadGaps(): Gap[] {
  const dir = path.join(ROOT, 'test-cases');
  if (!fs.existsSync(dir)) return [];
  const out: Gap[] = [];
  for (const f of fs.readdirSync(dir).filter((f) => /^VGU-\d+-.*\.md$/.test(f) && !f.includes('vague-prompt'))) {
    const ticket = f.match(/^VGU-(\d+)/)![1];
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      if (!/^\|\s*G\d+\s*\|/.test(line)) continue;
      const c = cells(line);
      const tcs = c.slice(2).map(tcList).find((x) => x) ?? [];
      const last = c[c.length - 1];
      const status = /^(open|closed|answered|resolved)/i.test(last) ? last.split(/[\s(—-]/)[0] : /\*\*Answered/.test(line) ? 'Answered' : 'see file';
      out.push({ id: c[0], ticket, tcs, status, question: c[1].slice(0, 160), source: `test-cases/${f}` });
    }
  }
  return out;
}

/* ------------------------------- Rules ------------------------------------ */
type Item = {
  id: string; title: string; where: string; project: string; status: string; retries: number;
  error: string; annotations: Annotation[]; attachments: string[]; redactions: number;
  rule: string; category: string; defects: Defect[]; gaps: Gap[]; signature: string;
};

const RULES: { id: string; category: string; test: (i: Item) => boolean }[] = [
  { id: 'R8 unexpected-pass', category: 'Defect maybe fixed', test: (i) => i.status === 'unexpected-pass' },
  { id: 'R1 edge-block', category: 'Firewall block', test: (i) => /\b403\b/.test(i.error + ann(i)) && /text\/html|<html|<!doctype|blockedAtEdge/i.test(i.error) },
  { id: 'R2 auth', category: 'Auth / session', test: (i) => /\b401\b/.test(i.error) || /actual-status: .*: 401/.test(ann(i)) || i.annotations.some((a) => a.type === 'auth-refresh') },
  { id: 'R4 network', category: 'Environment', test: (i) => /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|socket hang up|net::ERR_|Received:?\s*5\d\d\b/.test(i.error) || /: 5\d\d\b/.test(ann(i)) },
  { id: 'R5 timeout', category: 'Timing / flaky', test: (i) => i.status === 'timedOut' || i.status === 'flaky' || /Timeout \d+ms exceeded|Test timeout of/.test(i.error) },
  { id: 'R6 known-defect', category: 'Known defect', test: (i) => i.defects.length > 0 },
  { id: 'R7 known-gap', category: 'Known gap', test: (i) => i.gaps.length > 0 },
];
function ann(i: Item) {
  return i.annotations.map((a) => `${a.type}: ${a.description ?? ''}`).join('\n');
}

/** Same rule + same first error line with numbers, quotes and IDs blanked = same group. */
function signature(i: Item) {
  // Run-wide causes (R1, R2, R4, R5) fail many tests with different first lines (each starts with the role):
  // group them by the error code alone.
  if (/^R[1245] /.test(i.rule)) {
    const code = i.error.match(/E[A-Z]{4,}\b|socket hang up|net::ERR_\w+|Received:?\s*\d{3}|Timeout|text\/html/)?.[0] ?? i.status;
    return `${i.rule}|${code}`;
  }
  const first = i.error.split('\n').find((l) => l.trim()) ?? i.status;
  return `${i.rule}|${first.replace(/(["'`]).*?\1/g, '"…"').replace(/\b(API|DB)-\d+[a-z]?\b/g, 'ID').replace(/\d+/g, '#').trim()}`;
}

/* -------------------------------- Main ------------------------------------ */
// A stale packet must never be read as this run's: remove it before anything can fail.
fs.rmSync(PACKET, { force: true });

let report: PwReport;
try {
  report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (!Array.isArray(report.suites) || !report.stats) throw new Error('not a Playwright JSON report (no suites / stats)');
} catch (e) {
  console.error(`triage: can't read ${path.relative(ROOT, reportPath)}: ${(e as Error).message}\nNo packet written.`);
  process.exit(1);
}

const defects = loadDefects();
const gaps = loadGaps();
const items: Item[] = [];
const skips = new Map<string, string[]>();
let passed = 0;

function visit(suite: PwSuite) {
  for (const s of suite.suites ?? []) visit(s);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const last = t.results[t.results.length - 1];
      const id = spec.title.match(/\b(?:API|DB)-\d+[a-z]?\b/)?.[0] ?? spec.title.match(/VGU-\d+ TC \d+\.\d+[a-z]?/)?.[0] ?? '(no ID)';
      const annotations = [...(t.annotations ?? []), ...(last?.annotations ?? [])];
      if (t.status === 'skipped') {
        const reason = annotations.find((a) => a.type === 'skip' || a.type === 'fixme');
        const key = reason ? `${reason.type}: ${reason.description ?? '(no reason given)'}` : 'skipped (no reason given)';
        skips.set(key, [...(skips.get(key) ?? []), id]);
        continue;
      }
      if (t.status === 'expected') { passed++; continue; }
      const status = t.status === 'flaky' ? 'flaky' : last?.status === 'passed' && t.expectedStatus === 'failed' ? 'unexpected-pass' : last?.status ?? 'unknown';
      const counter = { n: 0 };
      const errs = [...(last?.errors ?? []), ...(last?.error && !(last.errors ?? []).length ? [last.error] : [])];
      // Playwright's "Call log" repeats request URLs (with tokens) and the values typed or clicked (e.g. a holder's
      // full name in a search test). Neither helps triage, and names aren't caught by redaction: drop it.
      const error = redact(stripAnsi(errs.map((e) => (e.message ?? '').replace(/\n?Call log:[\s\S]*?(?=\n\s*\n|\n---\n|$)/, '\n[call log omitted]')).join('\n---\n')), counter).split('\n').slice(0, MAX_ERROR_LINES).join('\n');
      const loc = errs.find((e) => e.location)?.location;
      // The test's own line first: the error's line is often inside a shared helper (utils/api/assertions.ts).
      const failedAt = loc ? `${path.relative(ROOT, loc.file).replace(/\\/g, '/')}:${loc.line}` : '';
      const testAt = `${spec.file.replace(/\\/g, '/')}:${spec.line}`; // relative to the repo root in the report
      const where = failedAt && failedAt !== testAt ? `${testAt}\` · failed at \`${failedAt}` : testAt;
      const baseId = id.replace(/[a-z]$/, '');
      const tc = id.match(/^VGU-(\d+) TC (\d+\.\d+)([a-z]?)$/);
      const blockedBy = [...spec.title.matchAll(/blocked by (G\d+)/g)].map((m) => m[1]);
      const item: Item = {
        id, title: redact(spec.title, counter), where, project: t.projectName, status, retries: last?.retry ?? 0,
        error, annotations: annotations.map((a) => ({ type: a.type, description: a.description && redact(a.description, counter) })),
        attachments: (last?.attachments ?? []).filter((a) => a.path).map((a) => `${a.name}: ${path.relative(ROOT, a.path!).replace(/\\/g, '/')}`),
        redactions: 0, rule: '—', category: 'Unclassified', signature: '',
        defects: defects.filter((d) => d.tests.includes(baseId)),
        gaps: tc ? gaps.filter((g) => g.ticket === tc[1] && (blockedBy.includes(g.id) || g.tcs.includes(tc[2]) || g.tcs.includes(tc[2] + tc[3]))) : [],
      };
      item.redactions = counter.n;
      const hit = RULES.find((r) => r.test(item));
      if (hit) { item.rule = hit.id; item.category = hit.category; }
      item.signature = signature(item);
      items.push(item);
    }
  }
}
report.suites.forEach(visit);

const groups = new Map<string, Item[]>();
for (const i of items) groups.set(i.signature, [...(groups.get(i.signature) ?? []), i]);

/* ------------------------------- Packet ----------------------------------- */
let sha = 'unknown';
try { sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* not a repo */ }
const skipCount = [...skips.values()].reduce((n, v) => n + v.length, 0);
const L: string[] = [];
L.push(`# Triage packet — run ${report.stats.startTime}`, '');
L.push(`Generated by \`pnpm triage\` (stage A, no AI). Source: \`${path.relative(ROOT, reportPath).replace(/\\/g, '/')}\`.`);
L.push(`- **Commit (HEAD when triaged, may differ from the run):** ${sha}`);
L.push(`- **Switches on in .env now (may differ from the run):** ${switchesOn.join(', ') || 'none'}`);
L.push(`- **Report stats:** expected ${report.stats.expected} · unexpected ${report.stats.unexpected} · flaky ${report.stats.flaky} · skipped ${report.stats.skipped}`);
L.push(`- **Counted here:** passed ${passed} · to triage ${items.length} in ${groups.size} group(s) · skipped ${skipCount}`);
L.push(`- **Redactions:** ${items.reduce((n, i) => n + i.redactions, 0)} · known defects loaded ${defects.length} · gaps loaded ${gaps.length}`);
if (report.errors?.length) L.push(`- **Run-level errors (outside any test):** ${report.errors.length} — see below`);
L.push('');

if (!items.length) L.push('**No failures to triage.**', '');
else {
  L.push('## Summary', '', '| # | Tests | Rule | Candidate category | Known links |', '|---|-------|------|--------------------|-------------|');
  [...groups.values()].forEach((g, n) => {
    const links = [...new Set(g.flatMap((i) => [...i.defects.map((d) => d.id), ...i.gaps.map((x) => `VGU-${x.ticket} ${x.id}`)]))].join(', ') || '—';
    L.push(`| T${n + 1} | ${g.map((i) => i.id).join(', ')} | ${g[0].rule} | ${g[0].category} | ${links} |`);
  });
  L.push('');
  [...groups.values()].forEach((g, n) => {
    L.push(`## T${n + 1} — ${g[0].category} (${g[0].rule})`, '');
    for (const i of g) {
      L.push(`### ${i.title.includes(i.id) ? i.title : `${i.id} — ${i.title}`}`, '');
      L.push(`- **Where:** \`${i.where}\` · project \`${i.project}\` · status **${i.status}** · retry ${i.retries} · redactions ${i.redactions}`);
      if (i.annotations.length) L.push(`- **Annotations:** ${i.annotations.map((a) => `\`${a.type}\` ${a.description ?? ''}`.trim()).join(' · ')}`);
      for (const d of i.defects) L.push(`- **Known defect ${d.id}** (\`${d.source}\`) — expected: ${d.expected} — **actual then:** ${d.actual}`);
      for (const x of i.gaps) L.push(`- **Gap VGU-${x.ticket} ${x.id}** [${x.status}] (\`${x.source}\`, affects ${x.tcs.join(', ') || '?'}): ${x.question}`);
      if (i.attachments.length) L.push(`- **Attachments (paths only, not read):** ${i.attachments.join(' · ')}`);
      L.push('', '```text', i.error || '(no error message)', '```', '');
    }
  });
}

if (report.errors?.length) {
  const counter = { n: 0 };
  L.push('## Run-level errors', '', '```text', redact(stripAnsi(report.errors.map((e) => e.message ?? '').join('\n---\n')), counter).split('\n').slice(0, MAX_ERROR_LINES * 2).join('\n'), '```', '');
}

L.push('## Skipped (not triaged)', '');
if (!skips.size) L.push('None.');
else for (const [reason, ids] of skips) L.push(`- ${ids.length} × ${reason} — ${ids.join(', ')}`);
L.push('');

fs.mkdirSync(path.dirname(PACKET), { recursive: true });
fs.writeFileSync(PACKET, L.join('\n'));
console.log(`triage: ${items.length} to triage in ${groups.size} group(s), ${passed} passed, ${skipCount} skipped → ${path.relative(ROOT, PACKET)}`);
