import { unstable_cache } from "next/cache";

export const CMS_CACHE_TAG = "cms";
export const CMS_REVALIDATE_SECONDS = 3600;

export function cmsCollectionTag(collection: string): string {
  return `${CMS_CACHE_TAG}:${collection}`;
}

/**
 * Public CMS reads go through the Next data cache so Neon only sees a query
 * when the cache is empty, expired, or revalidated by a CMS hook. The read
 * must throw on failure: `unstable_cache` does not store thrown errors, so a
 * database outage is never cached as an empty result.
 */
export function cmsCachedRead<Args extends unknown[], Result>(
  keyParts: string[],
  collections: string[],
  read: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(read, keyParts, {
    tags: [CMS_CACHE_TAG, ...collections.map(cmsCollectionTag)],
    revalidate: CMS_REVALIDATE_SECONDS,
  });
}
