/**
 * Claude Code PostToolUse hook (see .claude/settings.json).
 * After an Edit/Write to a test-data matrix, an API test pack, or API / DB test code, runs the traceability
 * check and reports any mismatch to Claude and the user. Silent when the file isn't relevant or all links agree.
 */
import { execFileSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let file = '';
try {
  const j = JSON.parse(input);
  file = String(j.tool_input?.file_path ?? j.tool_response?.filePath ?? '');
} catch {
  process.exit(0);
}
if (!/(test-data-matrix\.md|api-test-pack\.md|(api|db)-tests[\\/].*\.ts)$/.test(file)) process.exit(0);

let out = '';
let failed = false;
try {
  out = execFileSync(process.execPath, ['--no-warnings', 'scripts/check-traceability.mts'], { encoding: 'utf8' });
} catch (e) {
  out = String(e.stdout ?? e.message);
  failed = true;
}
const issues = out.split('\n').filter((l) => /^(ERROR|WARN)/.test(l));
if (!failed && issues.length === 0) process.exit(0);

const summary = out.trim().split('\n').pop();
console.log(
  JSON.stringify({
    systemMessage: `${summary} Run "pnpm trace" for details.`,
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext:
        `The edit to ${file} left the API test pack, test-data matrices and tests/api-test/ / tests/db-test/ out of step:\n${issues.join('\n')}\n` +
        "Fix the pack's Source column, the matrix row, or the spec so they agree. Tell the user what you changed.",
    },
  }),
);
