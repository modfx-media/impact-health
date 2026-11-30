import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { cmsDatabaseUrl } from "../../lib/cms/env";
import {
  formatDevPushRefusal,
  isDevPushBatch,
  type DevPushMarkerRow,
} from "../../lib/cms/dev-push-marker";
import { assertMigrationDirectory } from "../../lib/cms/migration-files";
import { SEO_MIGRATION_NAME } from "../../lib/cms/seo-meta-sql";
import { shouldMigrateDuringProductionBuild } from "../../lib/cms/schema-mode";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "../..");
const require = createRequire(import.meta.url);

type QueryResult = {
  rows: Array<Record<string, unknown>>;
  rowCount: number | null;
};

type PgClient = {
  connect(): Promise<void>;
  query(text: string, values?: readonly unknown[]): Promise<QueryResult>;
  end(): Promise<void>;
};

type PgClientConstructor = new (config: {
  connectionString: string;
  connectionTimeoutMillis?: number;
  query_timeout?: number;
}) => PgClient;

function openClient(connectionString: string): PgClient {
  const pg = require("pg") as { Client: PgClientConstructor };
  return new pg.Client({
    connectionString,
    connectionTimeoutMillis: 20_000,
    query_timeout: 20_000,
  });
}

export const payloadMigrateArgs = ["migrate"] as const;

const MIGRATE_TIMEOUT_MS = 120_000;

export function migrateChildEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base, NODE_ENV: "production" };
  delete env.PAYLOAD_SKIP_PROD_MIGRATIONS;
  delete env.PAYLOAD_FORCE_DRIZZLE_PUSH;
  return env;
}

export function redactSecrets(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, "postgresql://[redacted]")
    .replace(/([?&](?:password|pwd)=)[^&\s]+/gi, "$1[redacted]");
}

function databaseUrl(): string {
  return cmsDatabaseUrl();
}

async function withClient<T>(connectionString: string, fn: (client: PgClient) => Promise<T>): Promise<T> {
  const client = openClient(connectionString);
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function devPushMarkers(client: PgClient): Promise<DevPushMarkerRow[]> {
  const table = await client.query(
    "SELECT to_regclass('public.payload_migrations') AS regclass",
  );
  if (!table.rows[0]?.regclass) return [];
  const found = await client.query(
    "SELECT id, name, batch FROM payload_migrations WHERE batch = -1",
  );
  return found.rows.flatMap((row) =>
    isDevPushBatch(row.batch) ? [{ id: row.id, name: row.name, batch: row.batch }] : [],
  );
}

async function migrationRecorded(client: PgClient): Promise<boolean> {
  const found = await client.query(
    "SELECT name, batch FROM payload_migrations WHERE name = $1",
    [SEO_MIGRATION_NAME],
  );
  return found.rows.some((row) => row.name === SEO_MIGRATION_NAME && Number(row.batch) > 0);
}

async function runPayloadMigrate(): Promise<void> {
  const payloadBin = path.join(repoRoot, "node_modules/payload/bin.js");
  const child = spawn(process.execPath, [payloadBin, ...payloadMigrateArgs], {
    cwd: repoRoot,
    env: migrateChildEnv(process.env),
    stdio: ["ignore", "pipe", "pipe"],
  });

  let failure: string | null = null;
  let tail = "";
  const forward = (chunk: Buffer) => {
    const text = redactSecrets(chunk.toString("utf8"));
    process.stdout.write(text);
    tail = (tail + text).slice(-4000);
    if (
      tail.includes("Would you like to proceed") ||
      tail.includes("dynamically pushed changes")
    ) {
      failure = "Payload printed the dev-push confirmation prompt. Refusing to answer it.";
      child.kill("SIGTERM");
    }
  };
  child.stdout?.on("data", forward);
  child.stderr?.on("data", forward);

  const timeout = setTimeout(() => {
    failure = "payload migrate exceeded 120s. Refusing to wait on an interactive prompt.";
    child.kill("SIGKILL");
  }, MIGRATE_TIMEOUT_MS);

  let code: number;
  try {
    code = await new Promise<number>((resolve, reject) => {
      child.on("error", reject);
      child.on("exit", (exitCode) => resolve(exitCode ?? 1));
    });
  } finally {
    clearTimeout(timeout);
  }

  if (failure) throw new Error(failure);
  if (code !== 0) throw new Error(`payload migrate exited ${code}`);
}

export async function migrateProductionDatabase(): Promise<void> {
  if (!shouldMigrateDuringProductionBuild(process.env)) {
    console.log("[migrate] not a Vercel production build; skipping database migration");
    return;
  }

  const connectionString = databaseUrl();
  if (!connectionString) {
    throw new Error("[migrate] DATABASE_URL is required for the Vercel production build");
  }
  if (!process.env.PAYLOAD_SECRET) {
    throw new Error("[migrate] PAYLOAD_SECRET is required for the Vercel production build");
  }

  const markers = await withClient(connectionString, devPushMarkers);
  if (markers.length > 0) {
    throw new Error(formatDevPushRefusal(markers));
  }

  // Payload readMigrationFiles imports every .ts/.js in migrations/ except index.
  // Refuse before that import if a helper file is in the directory.
  assertMigrationDirectory(path.join(repoRoot, "migrations"));

  await runPayloadMigrate();

  const recorded = await withClient(connectionString, migrationRecorded);
  if (!recorded) {
    throw new Error(
      `[migrate] ${SEO_MIGRATION_NAME} was not recorded in payload_migrations. The build will not continue.`,
    );
  }
  console.log(`[migrate] ${SEO_MIGRATION_NAME} is recorded. Continuing to next build.`);
}
