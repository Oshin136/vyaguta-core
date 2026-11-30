/**
 * Reads the structure of the L&D Certifications tables from the QA database.   Run: pnpm db:schema
 *
 * Read-only, and metadata only: every query reads information_schema (tables, columns, indexes,
 * foreign keys). No rows are read from the tables themselves, so no personal data is returned.
 * Prints JSON; db-schema/VGU-13148-certifications-db-schema.md is written from it.
 *
 * Tables included: every table whose name contains "certif", plus the tables they link to through a
 * foreign key (e.g. tags). The HR `user` table is only named, never described: it's outside this
 * feature and its columns are personal-data fields.
 */
import { select } from '../db-tests/support/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  /* no .env — the DB helper reports the missing settings */
}

const NAME_ONLY = new Set(['user']);

// Q1 — tables whose name contains "certif"
const named = await select(
  `SELECT TABLE_NAME AS name FROM information_schema.TABLES
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME LIKE ? ORDER BY TABLE_NAME`,
  ['%certif%'],
);
const core = named.map((r) => r.name as string);
if (!core.length) throw new Error('no table name contains "certif"');

// Q2 — foreign keys from or to those tables, with their ON DELETE / ON UPDATE rules
const fks = await select(
  `SELECT k.TABLE_NAME AS fromTable, k.COLUMN_NAME AS fromColumn,
          k.REFERENCED_TABLE_NAME AS toTable, k.REFERENCED_COLUMN_NAME AS toColumn,
          k.CONSTRAINT_NAME AS name, r.DELETE_RULE AS onDelete, r.UPDATE_RULE AS onUpdate
   FROM information_schema.KEY_COLUMN_USAGE k
   JOIN information_schema.REFERENTIAL_CONSTRAINTS r
     ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
   WHERE k.TABLE_SCHEMA = DATABASE() AND k.REFERENCED_TABLE_NAME IS NOT NULL
     AND (k.TABLE_NAME IN (?) OR k.REFERENCED_TABLE_NAME IN (?))
   ORDER BY k.TABLE_NAME, k.COLUMN_NAME`,
  [core, core],
);

// Linked tables (e.g. tags) are described in full; NAME_ONLY tables appear only in foreignKeys.
const linked = new Set<string>();
for (const fk of fks) {
  if (core.includes(fk.fromTable) && !core.includes(fk.toTable) && !NAME_ONLY.has(fk.toTable)) linked.add(fk.toTable);
}
const tables = [...core, ...[...linked].sort()];

// Q3 — table engine, character set and approximate row count
const tableInfo = await select(
  `SELECT TABLE_NAME AS name, ENGINE AS engine, TABLE_COLLATION AS collation,
          TABLE_ROWS AS approxRows, TABLE_COMMENT AS comment
   FROM information_schema.TABLES
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?) ORDER BY TABLE_NAME`,
  [tables],
);

// Q4 — columns
const columns = await select(
  `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS name, COLUMN_TYPE AS type, IS_NULLABLE AS nullable,
          COLUMN_DEFAULT AS defaultValue, COLUMN_KEY AS keyType, EXTRA AS extra,
          COLLATION_NAME AS collation, COLUMN_COMMENT AS comment
   FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?)
   ORDER BY TABLE_NAME, ORDINAL_POSITION`,
  [tables],
);

// Q5 — indexes (unique keys and others)
const indexes = await select(
  `SELECT TABLE_NAME AS tableName, INDEX_NAME AS name, NON_UNIQUE AS nonUnique,
          GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columns
   FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?)
   GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
   ORDER BY TABLE_NAME, INDEX_NAME`,
  [tables],
);

console.log(JSON.stringify({ readAt: new Date().toISOString(), tables: tableInfo, columns, indexes, foreignKeys: fks }, null, 2));
