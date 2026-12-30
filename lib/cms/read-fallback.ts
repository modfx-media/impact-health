import { connection } from "next/server";

/**
 * `next build` sets this so a prerender with an unreachable CMS or API can
 * still emit the designed fallback. Runtime ISR must not take this path:
 * caching that fallback would replace the last good page.
 */
export function isNextProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

/**
 * Serve a designed fallback for this request only. `connection()` keeps the
 * render out of the ISR / data cache. During ISR background regeneration that
 * dynamic bailout fails the regenerate, so Next keeps the last good page.
 *
 * A 60s revalidate is not applied here: App Router `revalidate` is per route,
 * and the success path must stay on the existing 3600s ISR window. Runtime
 * fallbacks are uncached, so the next request retries. Build-time fallbacks
 * stay on the route revalidate and the existing on-demand CMS / Ranked hooks.
 */
export async function serveReadFallback<T>(
  fallback: T,
  connect: () => Promise<void> = connection,
): Promise<T> {
  if (!isNextProductionBuild()) {
    await connect();
  }
  return fallback;
}

export async function withReadFallback<T>(
  read: () => Promise<T>,
  fallback: T,
  label = "read",
  connect: () => Promise<void> = connection,
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    console.error(`[${label}]`, error);
    return serveReadFallback(fallback, connect);
  }
}
