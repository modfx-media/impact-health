import fs from "node:fs";

/**
 * Payload's `readMigrationFiles` imports every `.ts` and `.js` file in the
 * migration directory except `index.ts` / `index.js`. It has no ignore list.
 * Only `index` and timestamped migration files (`YYYYMMDD_HHMMSS_name.ts`)
 * belong there. Helpers and tests must live outside that directory.
 */
const INDEX_FILES = new Set(["index.ts", "index.js"]);
const MIGRATION_FILE = /^\d{8}_\d{6}_[A-Za-z0-9_]+\.(ts|js)$/;

export function isPayloadMigrationFile(name: string): boolean {
  return INDEX_FILES.has(name) || MIGRATION_FILE.test(name);
}

export function unexpectedMigrationFiles(names: readonly string[]): string[] {
  return names.filter((name) => !isPayloadMigrationFile(name)).sort();
}

export function assertMigrationDirectory(dir: string): void {
  const unexpected = unexpectedMigrationFiles(fs.readdirSync(dir));
  if (unexpected.length === 0) return;
  throw new Error(
    `migrations/ contains files Payload would import as migrations (${unexpected.join(", ")}). Move them out of migrations/.`,
  );
}
