import { sql } from "@payloadcms/db-vercel-postgres";
import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-vercel-postgres";
import { assertAdditiveMigration, downStatements, upStatements } from "../lib/cms/seo-meta-sql";

/**
 * Applied once by `payload migrate` in the Vercel production build, before
 * `next build`. Not applied from static generation workers.
 * Neon’s HTTP driver rejects multiple statements in one query.
 */

async function executeStatements(
  db: MigrateUpArgs["db"],
  statements: readonly string[],
): Promise<void> {
  for (const statement of statements) {
    await db.execute(sql.raw(statement) as never);
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  assertAdditiveMigration(upStatements);
  await executeStatements(db, upStatements);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // downStatements is empty so a rollback cannot drop columns or rewrite rows.
  await executeStatements(db, downStatements);
}
