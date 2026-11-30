# VGU-13148 — L&D Certifications: Database Schema & Feature Mapping

**Feature:** L&D Certifications Phase II. Tickets: VGU-13149 (Certifications page), VGU-13151 (Add New Certification), VGU-13152 (Add New Issuer).
**Source:** QA MySQL database, read with `pnpm db:schema` on 2026-11-30. The queries read structure only (`information_schema`), with no table rows, and ran on a read-only session (see "Database Rules" in `CLAUDE.md`).
**Endpoints** (E1 – E6) are the ones in `VGU-13148-certifications-api-test-pack.md` §1.

> Structure only. Nothing here says what the API or UI *does*. The schema shows what can be stored; the AC says what should happen. Where they differ, it's logged in §5 as a question, not treated as an answer.

---

## 1. Overview

| Table | Rows (approx.) | Holds | Used by |
|-------|---------------:|-------|---------|
| `certification_issuers` | 18 | Issuers (name, logo) | VGU-13152 create; VGU-13149 filter and certificate cell; VGU-13151 issuer dropdown |
| `certifications` | 26 | Certifications | VGU-13151 create; VGU-13149 table |
| `tags` | 45 | Tag names, shared by all certifications | VGU-13151 tag input; VGU-13149 Tags column and search |
| `certification_tags` | 109 | Certification ↔ tag links | VGU-13151 create; VGU-13149 Tags column |
| `emp_certifications` | 11 | Holders: one employee linked to one certification | VGU-13149 Holders / Expiring Soon / Overdue counts |
| `emp_certification_history` | 11 | Status history per holder | No AC in this repo (§3.4) |
| `user` | — | HR employee table (outside this feature) | Holder's employee; `created_by` / `updated_by` on every table above |

Row counts are InnoDB estimates from `information_schema.TABLES`, not exact counts.

**Applies to every table above, except `user`:**
- InnoDB, character set `utf8mb3`, collation `utf8mb3_general_ci` (§4, SC1 – SC2).
- `id` is `bigint` auto-increment.
- Audit columns: `created_by` → `user.id` (nullable) and `created_at` (`timestamp`, defaults to now). Every table except `certification_tags` also has `updated_by` → `user.id` and `updated_at` (nullable, no auto-update, so the app must set it).
- No soft-delete column (`deleted_at`, `is_deleted`).
- Every foreign key is `ON DELETE NO ACTION` / `ON UPDATE NO ACTION`: a parent row with children can't be deleted.

---

## 2. Tables and columns

Audit columns are left out below; see §1.

### 2.1 `certification_issuers`

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | E2 `id`; E1 `issuer.id`; the `issuerIds` filter on E1; E5 `issuerId` |
| `name` | varchar(255) | No | **UNIQUE** | VGU-13152 *Issuer Name* (E3 `name`). Shown in VGU-13149 Filter by Issuer and in VGU-13151's issuer dropdown (E2 `name`) |
| `logo_url` | varchar(500) | **Yes** | — | VGU-13152 *Image upload* (E3 `logo` file → stored URL); E2 / E1 `logoUrl`. Shown next to the certificate name (VGU-13149) |

`certificationCount` on E2 is not a column. The API calculates it from `certifications.issuer_id`.

### 2.2 `certifications`

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | E1 / E5 `id` |
| `name` | varchar(255) | No | **UNIQUE** | VGU-13151 *Certification Name* (E5 `name`); VGU-13149 *Certificate* column; searched by E1 `q` |
| `issuer_id` | bigint | **Yes** | FK → `certification_issuers.id` | VGU-13151 *Issuer* (E5 `issuerId`, required by the AC); E1 `issuer`; filtered by E1 `issuerIds` |
| `validity_duration` | int | **Yes** | — | VGU-13151 *Validity* (E5 `validityDuration`, months per the captures); VGU-13149 *Validity* column. NULL = "no expiration" is an assumption (API-49) |
| `is_active` | tinyint(1) | No | default **1** | E1 `isActive`. **Not in any AC** (VGU-13149 G23) |

### 2.3 `tags`

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | E6 / E1 / E5 `tags[].id` |
| `name` | varchar(255) | No | **UNIQUE** | VGU-13151 *Tag(s)*: sent by name in E5 `tags`. The server reuses an existing tag or creates a new one. Listed by E6 for suggestions; VGU-13149 *Tags* column; searched by E1 `q` |

### 2.4 `certification_tags`

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | — |
| `certification_id` | bigint | No | FK → `certifications.id`; **UNIQUE with `tag_id`** | Written by E5. One row per tag on the certification |
| `tag_id` | bigint | No | FK → `tags.id` | Read by E1 to build `tags[]` |

No `updated_by` / `updated_at`: links are added or removed, never changed.

### 2.5 `emp_certifications` (holders)

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | — |
| `user_id` | bigint | No | FK → `user.id` (**no unique key with `certification_id`**) | One holder. Counted in VGU-13149 *Holders* (E1 `holders`) |
| `certification_id` | bigint | No | FK → `certifications.id` | Groups holders per certification for the E1 counts |
| `issued_date` | date | **Yes** | — | NULL could mean "assigned but not earned yet". How it affects *Holders* is VGU-13149 G3 |
| `expiry_date` | date | **Yes** | — | Drives VGU-13149 *Expiring Soon* / *Overdue* (E1 `expiringSoon`, `overdue`). Stored per holder (VGU-13149 G20, §5) |
| `credential_id` | varchar(255) | Yes | — | **Not in any AC in this repo** |
| `certification_link` | varchar(500) | Yes | — | **Not in any AC in this repo** |
| `photo_url` | varchar(500) | Yes | — | **Not in any AC in this repo** |
| `requirement_type` | enum('MANDATORY','RECOMMENDED','SELF') | No | no default | **Not in any AC in this repo** |
| `deadline_date` | date | Yes | — | **Not in any AC in this repo** |

### 2.6 `emp_certification_history`

| Column | Type | Null | Key / default | Feature mapping |
|--------|------|------|---------------|-----------------|
| `id` | bigint | No | PK | — |
| `emp_certification_id` | bigint | No | FK → `emp_certifications.id` | One holder's history |
| `status` | enum('IN_PROCESS','FAILED','COMPLETED') | No | no default | Which statuses count toward the VGU-13149 counts is VGU-13149 G24 |
| `status_date` | date | No | — | — |

### 2.7 `user` (outside this feature)

Only the link matters here: `emp_certifications.user_id` and every `created_by` / `updated_by` point to `user.id`. This doc doesn't list the table's other columns: they're HR personal-data fields and not part of this feature.

---

## 3. Feature mapping

### 3.1 VGU-13152 — Add New Issuer (E3, then E2)

| UI field / rule | Stored in | Constraint |
|-----------------|-----------|------------|
| Issuer Name (required) | `certification_issuers.name` | NOT NULL, varchar(255), UNIQUE, case-insensitive (SC1) |
| Image upload (optional per AC) | file in image storage; URL in `certification_issuers.logo_url` | Nullable, varchar(500). The DB allows no logo, but the API rejects it today (defect DEF-1 in the API pack) |
| Duplicate name rejected | `certification_issuers_name_unique` | Enforced by the DB too (SC1) |
| "Immediately available" | No table: the page re-fetches E2 | — |

### 3.2 VGU-13151 — Add New Certification (E5, E6)

| UI field / rule | Stored in | Constraint |
|-----------------|-----------|------------|
| Certification Name | `certifications.name` | NOT NULL, varchar(255), UNIQUE, case-insensitive (SC1) |
| Issuer (required) | `certifications.issuer_id` | **Nullable** in the DB, so "required" is enforced by the API only (SQ1) |
| Tag(s) (required) | new names → `tags`; links → `certification_tags` | Tag names UNIQUE, case-insensitive; one link per (certification, tag). "At least one tag" isn't a DB rule (SQ2) |
| Validity (months) | `certifications.validity_duration` | Nullable int. No unit and no range in the DB (A2 in the API pack) |
| New certification is active | `certifications.is_active` | Default 1 |

### 3.3 VGU-13149 — Certifications page (E1, E2)

| UI element | Comes from | Notes |
|------------|------------|-------|
| Certificate (name + issuer logo) | `certifications.name`, `certification_issuers.logo_url` via `issuer_id` | A certification with `issuer_id` NULL can exist in the data (SQ1) |
| Tags (+N badge) | `tags.name` via `certification_tags` | Zero links possible in the data (VGU-13149 G21) |
| Validity | `certifications.validity_duration` | NULL display: VGU-13149 G9 |
| Holders | count of `emp_certifications` per certification | Duplicates possible (SC5); which rows count: VGU-13149 G3, G24 |
| Expiring Soon / Overdue | `emp_certifications.expiry_date` against today | Threshold: VGU-13149 G1, G2. `DATE` has no time zone (SC6) |
| Search | `certifications.name`, `tags.name` | Collation is case- and accent-insensitive (SC1); how the API matches is VGU-13149 G4 |
| Filter by Issuer | `certification_issuers` (E2); `certifications.issuer_id` (E1 `issuerIds`) | — |
| Inactive certifications | `certifications.is_active` | VGU-13149 G23 |

### 3.4 In the database, not in any AC in this repo

| Data | Where | Note |
|------|-------|------|
| Holder details: credential ID, link, photo, requirement type, deadline | `emp_certifications` | Likely a holder-details ticket in the same epic. Not confirmed (SQ4) |
| Holder status history | `emp_certification_history` | Affects the VGU-13149 counts only if the API reads it (VGU-13149 G24) |
| Who created or changed a record | `created_by`, `updated_by` | No AC shows this |

---

## 4. Constraints that matter for testing

| # | Fact (from the schema) | Test implication | Related |
|---|------------------------|------------------|---------|
| SC1 | `utf8mb3_general_ci` is **case- and accent-insensitive** and **ignores trailing spaces**, so `AWS`, `aws` and `AWS ` are the same value for the UNIQUE keys, and so are `Café` and `Cafe` | A name that differs only by case, accent or trailing space can't be stored next to the original. The API must reject it cleanly (400 / 409), never with a 500 | VGU-13152 G2, G3, G9; API-34, 56 |
| SC2 | `utf8mb3` can't store **4-byte characters** (emoji, some CJK) | Emoji in a name must be rejected cleanly or stored intact, never cut off. Defect DEF-3 (API pack §6.3) shows truncation today | VGU-13152 G4, TD-22 |
| SC3 | Names are **varchar(255)** | 255 is the largest possible limit, not the required one. 256 characters must give a 4xx, never a 500 | VGU-13152 G1; VGU-13149 D3; API-33, 70 |
| SC4 | One link per (certification, tag) | `["Agile", "agile", "Agile"]` must be merged or rejected by the API, or the insert fails | API-55; A3 |
| SC5 | **No unique key on (user, certification)** in `emp_certifications` | One employee can hold the same certification twice. Does *Holders* count them once? | VGU-13149 G3 |
| SC6 | `expiry_date`, `issued_date` are `DATE` (no time, no time zone) | Whether a date counts as "today" depends on the server's time zone | VGU-13149 D1, G2 |
| SC7 | All foreign keys are `NO ACTION`; no soft-delete | An issuer with certifications, or a certification with holders, can't be deleted. Records created by tests stay on QA (there's no delete endpoint either) | API pack §7 |
| SC8 | `logo_url` is nullable | The schema allows an issuer without a logo, as the AC says. The API's 400 "Image is required" is an API rule | DEF-1 |
| SC9 | `issuer_id` is nullable | Certifications without an issuer can exist (e.g. migrated data) | SQ1 |

---

## 5. Open questions / gaps

These come from the schema. Requirement gaps that already exist stay in the test-case files. The schema facts above are **hints** for them, not answers: the gaps stay open until the team confirms.

| ID | Question | Why it matters | Related |
|----|----------|----------------|---------|
| SQ1 | `certifications.issuer_id` is nullable. Can a certification without an issuer exist (Phase I data), and what does the Certificate cell and Filter by Issuer show for it? | No test covers a certification with no issuer | VGU-13149 2.1, 6.x; VGU-13151 |
| SQ2 | "At least one tag" and "issuer required" aren't DB rules. Is the API the only place they're enforced? | If yes, the API tests (API-51, 53) are the only proof | VGU-13149 G21 |
| SQ3 | Is `validity_duration` NULL the "no expiration" value? Is there a range? | The DB allows any int, including 0 and negatives | API pack A2; API-49, 54 |
| SQ4 | Which ticket owns the holder-detail columns (`credential_id`, `certification_link`, `photo_url`, `requirement_type`, `deadline_date`) and `emp_certification_history`? | Without an AC, they can't be tested here | §3.4 |
| SQ5 | Is a holder with NULL `expiry_date` "never expires" or "not counted"? | Changes Expiring Soon / Overdue | VGU-13149 G3, G20 |

**Existing gaps the schema gives hints for** (still open): VGU-13149 G3, G20, G21, G23, G24; VGU-13152 G1, G2, G3, G4, G9.
