import assert from "node:assert/strict";
import test from "node:test";
import {
  SEO_MIGRATION_NAME,
  assertAdditiveMigration,
  downStatements,
  upStatements,
} from "./seo-meta-sql";

const tables = [
  "pages",
  "_pages_v",
  "posts",
  "_posts_v",
  "staff",
  "_staff_v",
  "area_pages",
  "_area_pages_v",
];

const columns = [
  "meta_title",
  "meta_description",
  "meta_image_id",
  "meta_canonical_url",
  "meta_no_index",
  "meta_no_follow",
  "meta_exclude_from_sitemap",
];

test("SEO migration is only additive column adds", () => {
  assert.equal(SEO_MIGRATION_NAME, "20261127_030000_seo_meta_fields");
  assert.equal(upStatements.length, tables.length * columns.length);
  assert.equal(downStatements.length, 0);
  assert.doesNotThrow(() => assertAdditiveMigration(upStatements));
  const joined = upStatements.join("\n");
  assert.doesNotMatch(joined, /\b(DROP|UPDATE|DELETE|INSERT|TRUNCATE|CREATE TABLE)\b/i);
  for (const existing of [
    "payload_migrations",
    "media",
    "users",
    "header",
    "footer",
    "site_settings",
    "search",
    "payload_jobs",
    "payload_kv",
  ]) {
    assert.equal(joined.includes(`"${existing}"`), false);
  }
  for (const table of tables) {
    const prefix = table.startsWith("_") ? "version_" : "";
    for (const column of columns) {
      assert.equal(
        upStatements.includes(
          `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${prefix}${column}" ${columnType(column)}`,
        ),
        true,
        `${table}.${prefix}${column}`,
      );
    }
  }
});

function columnType(column: string): string {
  if (column === "meta_image_id") return "integer";
  if (column.endsWith("_index") || column.endsWith("_follow") || column.endsWith("_sitemap")) {
    return "boolean DEFAULT false";
  }
  return "varchar";
}

test("non-additive SQL is rejected", () => {
  assert.throws(() =>
    assertAdditiveMigration([
      'ALTER TABLE "pages" DROP COLUMN IF EXISTS "meta_title"',
    ]),
  );
  assert.throws(() =>
    assertAdditiveMigration([
      'UPDATE "pages" SET "meta_title" = "title"',
    ]),
  );
  assert.throws(() => assertAdditiveMigration([]));
});
