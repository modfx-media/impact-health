import { getPayload, type Where } from "payload";
import config from "@payload-config";
import { normalizeCmsPath } from "@/lib/cms/urls";
import { cmsDatabaseUrl } from "@/lib/cms/env";
import { withCMS } from "@/lib/cms/safe";
import { cmsCachedRead } from "@/lib/cms/cache";
import { isLivePost, publicPostQuery } from "@/lib/cms/live-post";

export type RoutedCollection = "pages" | "posts" | "staff" | "area-pages";

export type RoutedDoc = Record<string, unknown> & {
  id?: string | number;
  title?: string;
  name?: string;
  path?: string;
  slug?: string;
  canonicalUrl?: string | null;
  noIndex?: boolean | null;
  noFollow?: boolean | null;
  excludeFromSitemap?: boolean | null;
  meta?: {
    title?: string | null;
    description?: string | null;
    canonicalUrl?: string | null;
    noIndex?: boolean | null;
    noFollow?: boolean | null;
    excludeFromSitemap?: boolean | null;
    image?: unknown;
  };
};

export type RoutedContent = {
  collection: RoutedCollection;
  doc: RoutedDoc;
};

const collections: RoutedCollection[] = [
  "pages",
  "posts",
  "staff",
  "area-pages",
];

const loadPublishedRoutedContent = cmsCachedRead(
  ["cms-routed-content"],
  collections,
  async (cmsPath: string): Promise<RoutedContent | null> => {
    if (!process.env.PAYLOAD_SECRET || !cmsDatabaseUrl()) return null;

    const payload = await getPayload({ config });

    for (const collection of collections) {
      const pathWhere: Where = {
        and: [
          { path: { equals: cmsPath } },
          { _status: { equals: "published" } },
        ],
      };
      const query =
        collection === "posts"
          ? publicPostQuery({ where: pathWhere })
          : { draft: false, overrideAccess: false, where: pathWhere };
      const result = await payload.find({
        collection,
        where: query.where,
        limit: 1,
        depth: 2,
        draft: false,
        overrideAccess: false,
      });
      const doc = result.docs[0] as unknown as RoutedDoc | undefined;
      if (!doc) continue;
      if (
        collection === "posts" &&
        !isLivePost(doc as { _status?: string | null; publishDate?: string | null })
      ) {
        continue;
      }
      return { collection, doc };
    }
    return null;
  },
);

export async function queryRoutedContentByPath(
  path: string,
): Promise<RoutedContent | null> {
  return withCMS(async () => {
    const cmsPath = normalizeCmsPath(path);
    if (!cmsPath) return null;
    return loadPublishedRoutedContent(cmsPath);
  }, null);
}
