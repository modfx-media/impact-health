import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { cmsDatabaseUrl } from "@/lib/cms/env";
import { cmsCachedRead } from "@/lib/cms/cache";
import { isLivePost, publicPostQuery } from "@/lib/cms/live-post";
import { withCMS } from "@/lib/cms/safe";
import type { RoutedCollection } from "@/lib/cms/query";
import { publicPath } from "@/lib/cms/urls";

const collections: RoutedCollection[] = [
  "pages",
  "posts",
  "staff",
  "area-pages",
];

function docPublicPath(doc: {
  path?: unknown;
  slug?: unknown;
}): string | null {
  const pathValue =
    typeof doc.path === "string"
      ? doc.path
      : typeof doc.slug === "string"
        ? `/${doc.slug}`
        : null;
  return pathValue ? publicPath(pathValue) : null;
}

const legacyExclusionWhere: Where = {
  or: [
    { noIndex: { equals: true } },
    { excludeFromSitemap: { equals: true } },
  ],
};

const exclusionWhere: Where = {
  or: [
    { noIndex: { equals: true } },
    { excludeFromSitemap: { equals: true } },
    { "meta.noIndex": { equals: true } },
    { "meta.excludeFromSitemap": { equals: true } },
  ],
};

const publishedStatus: Where = { _status: { equals: "published" } };

function publishedFind(collection: RoutedCollection, where?: Where) {
  if (collection === "posts") return publicPostQuery({ where });
  return {
    draft: false,
    overrideAccess: false,
    where: where ? { and: [where, publishedStatus] } : publishedStatus,
  };
}

const loadSitemapExclusions = cmsCachedRead(
  ["cms-sitemap-exclusions"],
  collections,
  async (): Promise<string[]> => {
    const payload = await getPayload({ config });
    const excluded = new Set<string>();

    for (const collection of collections) {
      const posts = collection === "posts";
      let result;
      try {
        const query = publishedFind(collection, exclusionWhere);
        result = await payload.find({
          collection,
          where: query.where,
          limit: 1000,
          depth: 0,
          draft: query.draft,
          overrideAccess: query.overrideAccess,
          pagination: false,
        });
      } catch (error) {
        // Meta columns are added by the production migration. Until then,
        // keep honoring the legacy top-level flags.
        console.error("[cms] sitemap meta exclusions", collection, error);
        const query = publishedFind(collection, legacyExclusionWhere);
        result = await payload.find({
          collection,
          where: query.where,
          limit: 1000,
          depth: 0,
          draft: query.draft,
          overrideAccess: query.overrideAccess,
          pagination: false,
        });
      }

      for (const doc of result.docs) {
        if (posts && !isLivePost(doc)) continue;
        const pathValue = docPublicPath(doc);
        if (pathValue) excluded.add(pathValue);
      }
    }

    return [...excluded];
  },
);

export async function cmsSitemapExclusions(): Promise<Set<string>> {
  return withCMS(async () => {
    if (!process.env.PAYLOAD_SECRET || !cmsDatabaseUrl()) {
      return new Set<string>();
    }
    return new Set(await loadSitemapExclusions());
  }, new Set<string>());
}

const loadSitemapLastModified = cmsCachedRead(
  ["cms-sitemap-last-modified"],
  collections,
  async (): Promise<[string, string][]> => {
    const payload = await getPayload({ config });
    const dates = new Map<string, string>();
    const failures: unknown[] = [];

    for (const collection of collections) {
      const posts = collection === "posts";
      const query = posts
        ? publicPostQuery({})
        : publishedFind(collection, undefined);
      let result;
      try {
        result = await payload.find({
          collection,
          where: query.where,
          limit: 1000,
          depth: 0,
          draft: query.draft,
          overrideAccess: query.overrideAccess,
          pagination: false,
        });
      } catch (error) {
        console.error("[cms] sitemap dates", collection, error);
        failures.push(error);
        continue;
      }

      for (const doc of result.docs) {
        if (posts && !isLivePost(doc)) continue;
        const pathValue = docPublicPath(doc);
        if (!pathValue) continue;
        const source =
          typeof doc.sourceUpdatedAt === "string"
            ? doc.sourceUpdatedAt
            : typeof doc.updatedAt === "string"
              ? doc.updatedAt
              : null;
        if (source) dates.set(pathValue, source);
      }
    }

    // A partial map must not be cached for an hour; throwing skips the cache.
    if (failures.length > 0) throw failures[0];
    return [...dates.entries()];
  },
);

/** Prefer CMS `sourceUpdatedAt` / `updatedAt` for sitemap lastModified. */
export async function cmsSitemapLastModified(): Promise<Map<string, Date>> {
  return withCMS(async () => {
    if (!process.env.PAYLOAD_SECRET || !cmsDatabaseUrl()) {
      return new Map<string, Date>();
    }
    const entries = await loadSitemapLastModified();
    return new Map(entries.map(([key, value]) => [key, new Date(value)]));
  }, new Map<string, Date>());
}
