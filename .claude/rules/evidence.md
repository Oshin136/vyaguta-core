---
paths:
  - "defects/**"
  - "reports/**"
---

# Evidence Rules for Defect Reports and Reports

Shared by `defects/` and `reports/`. What each must contain: `.claude/rules/defects.md` and `.claude/rules/reports.md`. Where they go and how they're named: the Files table in the root `CLAUDE.md`.

- **Every claim names its source:** a run (the API test pack's §7 *Run results*, which gives its level and code version), a test ID, a file, a capture, or a schema finding. A claim with no source is left out or marked *not checked*.
- **Label every finding** as **confirmed** (shown by a run, response or file), **likely** (inferred, not tested), or **not checked**. Never let *likely* read as *confirmed*.
- **Don't estimate a figure on your own.** Times, counts and percentages come from a run, a file or the user. A figure only the user knows (e.g. how long something took) stays blank (`⏳`) until they give it. If the user explicitly asks Claude to estimate, label every such figure *Claude's estimate, not measured*, at the table and in the Limits section, and show ranges, not single numbers. Counts are never estimated: count them.
- **Name the code version a result comes from.** If the code changed after a run, say which results come from the earlier code.
- **Say what wasn't tested.** "Not tested" is a result, and it gets its own section or rows.
- **Don't run anything to fill a gap without asking.** A DB query that would confirm something is written out (read-only, `?` placeholders) and marked *not run*. The Database Rules in the root `CLAUDE.md` apply.
- **Personal data stays out.** Use record IDs and role names, never people's names or emails.
- **Check before finishing:** re-read every number and claim against its source. If an older record disagrees with what you count now, report both and say which one you used. Don't silently correct the old record.
