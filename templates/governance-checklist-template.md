# AI Output Checklist

Run it before you share, merge or submit anything AI helped write: test cases, test data, test code, defect reports, summaries, prompts, published pages. It has four questions and 14 checks.

**How to run it**
1. Take the deliverable and find its source: the requirement, a capture, a run record, or a rule.
2. For each check, do what "How" says. Compare with the *source*, never with other AI text.
3. Mark each check ✅ pass, ⚠ finding or ⏸ not checked, in the result table at the end.
4. Fix, then re-read the file. A finding isn't fixed until you've seen the fix.

**Three rules**
- **Never print a secret.** Report the file and line only.
- **"Not checked" is a result.** Say why. Never write "pass" for it.
- **Don't run anything to fill a gap** (a query, a test run) without the owner's OK.

---

## 1. Invented requirements: did AI make something up?

| # | Check | How |
|---|-------|-----|
| 1.1 | Every rule, limit, message and feature traces to a source: the requirement, a capture, or an open question | Take each statement and find its source line. No source means invented |
| 1.2 | Nothing is assumed where the requirement is silent | Search for numbers, quoted messages, and words like edit, delete, export. Each needs a source or an open question |
| 1.3 | Open questions stay open: dependent expected results say "blocked by", and something merely *observed* isn't written as a requirement | Read expected results next to the open-questions list |

## 2. Unverified SQL and code: was it checked, or does it only look right?

| # | Check | How |
|---|-------|-----|
| 2.1 | SQL is read-only, uses placeholders, and says whether it was run | Search for SQL; read each block and the text around it |
| 2.2 | Every assertion can fail, and each new test was seen failing on purpose | Ask of each assertion: which wrong answer turns it red? Look for a note that it was broken and went red |
| 2.3 | "Passes" and "covers" claims name the run and the code version | Match each claim to a run record; note any code that changed after the run |
| 2.4 | Safety limits hold: writes to shared environments are switched off by default, and guards can't be bypassed | Read the guard code and try to get a forbidden statement past it on paper |

## 3. Exposed sensitive data: could someone get something they shouldn't?

| # | Check | How |
|---|-------|-----|
| 3.1 | No secrets (tokens, passwords, keys, internal hosts) in files, history or published pages, and secret files aren't tracked | Search for token and password patterns and IP addresses; check the ignore file and the tracked-files list. Skip the real secrets file and print locations only |
| 3.2 | No personal data (names, emails, IDs). Use role names and record IDs | Search for `@` and name-like text, including headers such as an assignee |
| 3.3 | What was pasted into AI was cleaned first | Ask whoever ran the session. If nobody can say, mark *not checked* |

## 4. Overstated conclusions: does it claim more than the evidence shows?

| # | Check | How |
|---|-------|-----|
| 4.1 | A cause is "confirmed" only if it was reproduced, fits all the evidence, and happens before the effect. Otherwise it is "probable, not confirmed" | Read every "because" and "caused by" |
| 4.2 | Every figure has a source and recounts, and estimates are labelled | Recount the headline figures |
| 4.3 | The same fact has the same value in every file (counts, IDs, open or answered) | Pick five facts and look each up wherever it appears |
| 4.4 | What wasn't tested is stated, and human decisions (severity, approval) are written as the human's | Compare what ran with what was designed. Search for "severity" and "approved" |

---

## Result table

Rank each ⚠ finding: **must-fix** (wrong, unsafe or misleading) · **should-fix** (unclear or inconsistent) · **nit** (wording).

| Where (file:line) | Check | ✅ ⚠ ⏸ | Rank | What it was checked against | Fix |
|-------------------|-------|--------|------|-----------------------------|-----|
| | | | | | |

**Not checked, and why:** …
