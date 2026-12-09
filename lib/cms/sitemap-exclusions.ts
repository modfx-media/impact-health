import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { cmsDatabaseUrl } from "@/lib/cms/env";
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

export async function cmsSitemapExclusions(): Promise<Set<string>> {
  return withCMS(async () => {
    if (!process.env.PAYLOAD_SECRET || !cmsDatabaseUrl()) {
      return new Set<string>();
    }

    const payload = await getPayload({ config });
    const excluded = new Set<string>();

    for (const collection of collections) {
      const posts = collection === "posts";
      let result;
      try {
        const query = posts
          ? publicPostQuery({ where: exclusionWhere })
          : { draft: false, overrideAccess: true, where: exclusionWhere };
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
        const query = posts
          ? publicPostQuery({ where: legacyExclusionWhere })
          : { draft: false, overrideAccess: true, where: legacyExclusionWhere };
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

    return excluded;
  }, new Set<string>());
}

/** Prefer CMS `sourceUpdatedAt` / `updatedAt` for sitemap lastModified. */
export async function cmsSitemapLastModified(): Promise<Map<string, Date>> {
  return withCMS(async () => {
    if (!process.env.PAYLOAD_SECRET || !cmsDatabaseUrl()) {
      return new Map<string, Date>();
    }

    const payload = await getPayload({ config });
    const dates = new Map<string, Date>();

    for (const collection of collections) {
      const posts = collection === "posts";
      const query = posts
        ? publicPostQuery({})
        : { draft: false, overrideAccess: true, where: undefined as Where | undefined };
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
        if (source) dates.set(pathValue, new Date(source));
      }
    }

    return dates;
  }, new Map<string, Date>());
}
