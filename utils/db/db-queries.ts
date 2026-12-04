/**
 * Read-only queries the DB tests use, one function per question. All go through `select()` in ./db.ts
 * (read-only guard, `?` placeholders). Table and column names: db-schema/VGU-13148-certifications-db-schema.md.
 */
import { select } from './db.ts';

export interface TagRow { id: number; name: string }
interface CertificationRow {
  id: number;
  name: string;
  issuerId: number | null;
  validityDuration: number | null;
  isActive: boolean;
  createdBy: number | null;
}

const toTag = (r: Record<string, unknown>): TagRow => ({ id: Number(r.id), name: String(r.name) });
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** Every tag in the `tags` table, oldest first. */
export async function allTagsInDb(): Promise<TagRow[]> {
  return (await select('SELECT id, name FROM tags ORDER BY id')).map(toTag);
}

/**
 * Tags whose name matches `name`. The column's collation ignores case, accents and trailing spaces,
 * so this also finds near-duplicates (`Agile` / `agile`).
 */
export async function tagsNamed(name: string): Promise<TagRow[]> {
  return (await select('SELECT id, name FROM tags WHERE name = ? ORDER BY id', [name])).map(toTag);
}

/** The stored certification, or undefined if there is no row with that ID. */
export async function certificationRow(id: number): Promise<CertificationRow | undefined> {
  const [r] = await select(
    'SELECT id, name, issuer_id, validity_duration, is_active, created_by FROM certifications WHERE id = ?',
    [id],
  );
  if (!r) return undefined;
  return {
    id: Number(r.id),
    name: String(r.name),
    issuerId: numOrNull(r.issuer_id),
    validityDuration: numOrNull(r.validity_duration),
    isActive: Number(r.is_active) === 1,
    createdBy: numOrNull(r.created_by),
  };
}

/** The tags linked to a certification through `certification_tags`. */
export async function certificationTagLinks(certificationId: number): Promise<TagRow[]> {
  return (
    await select(
      `SELECT t.id, t.name FROM certification_tags ct JOIN tags t ON t.id = ct.tag_id
       WHERE ct.certification_id = ? ORDER BY t.id`,
      [certificationId],
    )
  ).map(toTag);
}

export interface ColumnRow { table: string; column: string; type: string }

/** Table and column names (metadata only, no table rows) of the tables whose name matches `pattern`, e.g. '%designation%'. */
export async function columnsOfTablesLike(pattern: string): Promise<ColumnRow[]> {
  const rows = await select(
    `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, DATA_TYPE AS dataType
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME LIKE ?
     ORDER BY TABLE_NAME, ORDINAL_POSITION`,
    [pattern],
  );
  return rows.map((r) => ({ table: String(r.tableName), column: String(r.columnName), type: String(r.dataType) }));
}

export interface DesignationRow { id: number; name: string; active: boolean }

/** Every row of `designation` (id, name, active flag), by id. Designation names only: no personal data. */
export async function allDesignationsInDb(): Promise<DesignationRow[]> {
  const rows = await select('SELECT id, name, CAST(status AS UNSIGNED) AS active FROM designation ORDER BY id');
  return rows.map((r) => ({ id: Number(r.id), name: String(r.name), active: Number(r.active) === 1 }));
}
