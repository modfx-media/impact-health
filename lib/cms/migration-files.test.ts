import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isPayloadMigrationFile, unexpectedMigrationFiles } from "./migration-files";

const migrationsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../migrations",
);

test("Payload migration names are timestamped files or index", () => {
  assert.equal(isPayloadMigrationFile("index.ts"), true);
  assert.equal(isPayloadMigrationFile("index.js"), true);
  assert.equal(isPayloadMigrationFile("20261127_030000_seo_meta_fields.ts"), true);
  assert.equal(isPayloadMigrationFile("seo-meta-sql.ts"), false);
  assert.equal(isPayloadMigrationFile("seo-migration.test.ts"), false);
});

test("the migrations directory has no files Payload would treat as migrations by mistake", () => {
  const names = fs.readdirSync(migrationsDir);
  assert.deepEqual(unexpectedMigrationFiles(names), []);
  assert.deepEqual(names.filter((name) => name.endsWith(".ts")).sort(), [
    "20261127_030000_seo_meta_fields.ts",
    "index.ts",
  ]);
});
