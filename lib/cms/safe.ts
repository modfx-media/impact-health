import { withReadFallback } from "@/lib/cms/read-fallback";

/**
 * Run a CMS read. Failures never return the fallback from inside a cached
 * function: the read throws, this caller catches, and `connection()` keeps
 * the fallback render out of the ISR cache.
 */
export async function withCMS<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  return withReadFallback(fn, fallback, "cms");
}
