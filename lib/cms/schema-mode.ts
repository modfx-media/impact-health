/**
 * Payload records a `payload_migrations` row with `batch = -1` when `push`
 * runs outside production (`pushDevSchema`). `migrate()` then asks
 * "Would you like to proceed? (y/N)" and waits on stdin. Production must
 * not push, and static generation must not call `migrate()`.
 */

const PRODUCTION_BUILD_PHASE = "phase-production-build";

export function shouldPushSchema(env: NodeJS.ProcessEnv): boolean {
  if (env.NODE_ENV === "production") return false;
  if (env.VERCEL) return false;
  if (env.CMS_IMPORT_APPLY === "1") return false;
  if (env.PAYLOAD_PUSH === "false") return false;
  return true;
}

/**
 * Auto-migrate when a production server initializes Payload.
 * `next build` must not: the build script sets PAYLOAD_SKIP_PROD_MIGRATIONS
 * on that child, and Next sets NEXT_PHASE and IS_NEXT_WORKER for static
 * workers. The `payload migrate` process does not set those, so it still
 * applies migrations once before page generation.
 */
export function shouldRunProdMigrations(env: NodeJS.ProcessEnv): boolean {
  if (env.VERCEL_ENV !== "production") return false;
  if (env.PAYLOAD_SKIP_PROD_MIGRATIONS === "1") return false;
  if (env.NEXT_PHASE === PRODUCTION_BUILD_PHASE) return false;
  if (env.IS_NEXT_WORKER === "true") return false;
  return true;
}

export function shouldMigrateDuringProductionBuild(env: NodeJS.ProcessEnv): boolean {
  return env.VERCEL_ENV === "production";
}
