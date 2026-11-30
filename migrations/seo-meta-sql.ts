/**
 * Additive columns for the Payload SEO `meta` group on PostgreSQL 18.
 * Production already has these tables (dev push): pages, posts, staff,
 * area_pages, and their `_v` version tables. Statements only add columns
 * with IF NOT EXISTS, so a column the dev push already created is a no-op.
 * No CREATE, DROP, UPDATE, or INSERT.
 */

export const SEO_MIGRATION_NAME = "20261127_030000_seo_meta_fields";

const tables = [
  { name: "pages", versions: "_pages_v" },
  { name: "posts", versions: "_posts_v" },
  { name: "staff", versions: "_staff_v" },
  { name: "area_pages", versions: "_area_pages_v" },
] as const;

const metaColumns = [
  ["meta_title", "varchar"],
  ["meta_description", "varchar"],
  ["meta_image_id", "integer"],
  ["meta_canonical_url", "varchar"],
  ["meta_no_index", "boolean DEFAULT false"],
  ["meta_no_follow", "boolean DEFAULT false"],
  ["meta_exclude_from_sitemap", "boolean DEFAULT false"],
] as const;

const additiveStatement =
  /^ALTER TABLE "[a-z0-9_]+" ADD COLUMN IF NOT EXISTS "[a-z0-9_]+" (?:varchar|integer|boolean DEFAULT false)$/;

function addColumns(table: string, version: boolean): string[] {
  const prefix = version ? "version_" : "";
  return metaColumns.map(
    ([name, type]) =>
      `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${prefix}${name}" ${type}`,
  );
}

export const upStatements: readonly string[] = tables.flatMap(({ name, versions }) => [
  ...addColumns(name, false),
  ...addColumns(versions, true),
]);

export const downStatements: readonly string[] = [];

export function assertAdditiveMigration(statements: readonly string[]): void {
  if (statements.length === 0) {
    throw new Error("SEO migration has no statements");
  }
  for (const statement of statements) {
    if (!additiveStatement.test(statement)) {
      throw new Error(`Refusing non-additive SQL: ${statement}`);
    }
    if (/\b(DROP|UPDATE|DELETE|INSERT|TRUNCATE|ALTER COLUMN|RENAME)\b/i.test(statement)) {
      throw new Error(`Refusing non-additive SQL: ${statement}`);
    }
  }
}
