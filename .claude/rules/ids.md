---
paths:
  - "test-cases/**"
  - "test-data/**"
  - "api-test-packs/**"
  - "db-schema/**"
  - "defects/**"
  - "templates/**"
---

# IDs in QA documents

One name means one thing. Before you add a new kind of ID, add it to this table first.

Every ID has one prefix, one meaning and one home file. Use the next free number; never reuse a number after its row is deleted (mark the row *Removed* instead).

| ID | Means | Defined in | Unique within |
|----|-------|-----------|---------------|
| `1.1`, `2.3` … | Test case (section.row) | Test-case file | The ticket |
| `G1` … | Open question / gap in the requirement | Test-case file, "Open Questions / Gaps" | The ticket |
| `R1` … | Risk (risk register) | Test-case file, "Risks" (`workflows/requirement-to-test-workflow.md` step 4) | The ticket |
| `TD-01` … | Test-data row (always 2+ digits: `TD-07`) | Test-data matrix | The ticket |
| `D1` … | Data-level question (no hyphen) | Test-data matrix | The ticket |
| `C1` …, `U1` … | Seed certification / seed user | Test-data matrix, seed dataset | The ticket |
| `E1` … | API endpoint | API test pack §1 | **All packs** |
| `API-01` … | API test (2+ digits) | API test pack | **All packs** — `pnpm trace` fails on a repeat |
| `DB-01` … | DB test (2+ digits) | API test pack §8 | **All packs** — `pnpm trace` fails on a repeat |
| `A1` … | API assumption / question for the team | API test pack | The pack |
| `N1` … | API observation (behaviour found on QA, not in the AC) | API test pack | The pack |
| `DEF-1` … | Confirmed defect | API test pack, Defects | **All packs** |
| `EV1` … | Evidence item in a defect investigation (not `E`, which is an endpoint) | Defect report, Evidence | The report |
| `H1` … | Hypothesis in a defect investigation | Defect report, Ruled out | The report |
| `SC1` … | Schema constraint finding | DB schema notes | The ticket |
| `SQ1` … | Schema question | DB schema notes | The ticket |
- **Not IDs:** formula variables in matrices (`D0` = today's date, `T` = the expiry threshold, `K`, `Lmax`, `Lt`). Define each in the matrix where it's used. Don't create a new variable that looks like a registered ID (`G1`, `C2`).
- **New prefix:** pick one that isn't in this table or the variable list, and add a row before you use it.

## Referring to an ID

- **Same file:** the bare ID — `G4`, `TD-12`, `A2`.
- **Another ticket's file:** ticket + ID — `VGU-13149 G4`, `VGU-13149 TD-12`. Test cases take `TC`: `VGU-13152 TC 3.5`.
- **An API pack:** the pack's ticket + ID — `VGU-13148 A2`, `VGU-13148 N7`, sections `VGU-13148 §7`. Never `API pack A2`: A and N restart in every pack.
- **Globally unique IDs** (`E1`, `API-29`, `DB-01`, `DEF-1`) need no prefix anywhere.
- **Ranges:** `TD-12 – TD-14` (en dash, spaces) and lists `TD-12, TD-66` — the format `pnpm trace` parses in the Source column.
