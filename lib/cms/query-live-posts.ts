import { getPayload, type Where } from "payload";
import config from "@payload-config";
import type { Post } from "@/payload-types";
import { cmsDatabaseUrl } from "@/lib/cms/env";
import {
  blogSlugFromPost,
  isLivePost,
  publicPostQuery,
} from "@/lib/cms/live-post";

export type LivePostsResult =
  | { ok: true; docs: Post[] }
  | { ok: false; error: unknown };

export type LivePostBySlugResult =
  | { ok: true; doc: Post | null }
  | { ok: false; error: unknown };

export type LivePostSlugsResult =
  | { ok: true; slugs: string[] }
  | { ok: false; error: unknown };

function canQueryCms(): boolean {
  return Boolean(process.env.PAYLOAD_SECRET && cmsDatabaseUrl());
}

export async function findLivePosts(options: {
  draft?: boolean;
  where?: Where;
  limit?: number;
  sort?: string;
  depth?: number;
  now?: Date;
}): Promise<LivePostsResult> {
  if (!canQueryCms()) return { ok: true, docs: [] };
  const query = publicPostQuery({
    draft: options.draft,
    where: options.where,
    now: options.now,
  });
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "posts",
      depth: options.depth ?? 0,
      draft: query.draft,
      overrideAccess: query.overrideAccess,
      limit: options.limit ?? 500,
      pagination: false,
      sort: options.sort,
      where: query.where,
    });
    const docs = result.docs.filter((doc) => query.draft || isLivePost(doc, options.now));
    return { ok: true, docs };
  } catch (error) {
    console.error("[cms] posts query failed", error);
    return { ok: false, error };
  }
}

export async function findLivePostBySlug(
  slug: string,
  draft = false,
): Promise<LivePostBySlugResult> {
  const result = await findLivePosts({
    draft,
    depth: 1,
    limit: 5,
    where: {
      or: [{ slug: { equals: slug } }, { path: { equals: `/blog/${slug}` } }],
    },
  });
  if (!result.ok) return result;
  const doc = result.docs.find((item) => item.slug === slug) ?? result.docs[0] ?? null;
  if (doc && !draft && !isLivePost(doc)) return { ok: true, doc: null };
  return { ok: true, doc };
}

export async function findLivePostSlugs(): Promise<LivePostSlugsResult> {
  const result = await findLivePosts({ draft: false, depth: 0, limit: 1000 });
  if (!result.ok) return result;
  const slugs = [
    ...new Set(
      result.docs
        .map((doc) => blogSlugFromPost(doc))
        .filter((slug): slug is string => Boolean(slug)),
    ),
  ];
  return { ok: true, slugs };
}
