import { getPayload, type Where } from "payload";
import config from "@payload-config";
import type { Post } from "@/payload-types";
import { cmsDatabaseUrl } from "@/lib/cms/env";
import { cmsCachedRead } from "@/lib/cms/cache";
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

type LivePostsArgs = {
  where?: Where;
  limit: number;
  sort?: string;
  depth: number;
};

function canQueryCms(): boolean {
  return Boolean(process.env.PAYLOAD_SECRET && cmsDatabaseUrl());
}

const loadPublishedPosts = cmsCachedRead(
  ["cms-published-posts"],
  ["posts"],
  async ({ where, limit, sort, depth }: LivePostsArgs): Promise<Post[]> => {
    const query = publicPostQuery({ where });
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "posts",
      depth,
      draft: false,
      overrideAccess: false,
      limit,
      pagination: false,
      sort,
      where: query.where,
    });
    return result.docs.filter((doc) => isLivePost(doc));
  },
);

export async function findLivePosts(options: {
  where?: Where;
  limit?: number;
  sort?: string;
  depth?: number;
}): Promise<LivePostsResult> {
  if (!canQueryCms()) return { ok: true, docs: [] };
  try {
    const docs = await loadPublishedPosts({
      where: options.where,
      limit: options.limit ?? 500,
      sort: options.sort,
      depth: options.depth ?? 0,
    });
    return { ok: true, docs };
  } catch (error) {
    console.error("[cms] posts query failed", error);
    return { ok: false, error };
  }
}

export async function findLivePostBySlug(
  slug: string,
): Promise<LivePostBySlugResult> {
  const result = await findLivePosts({
    depth: 1,
    limit: 5,
    where: {
      or: [{ slug: { equals: slug } }, { path: { equals: `/blog/${slug}` } }],
    },
  });
  if (!result.ok) return result;
  const doc = result.docs.find((item) => item.slug === slug) ?? result.docs[0] ?? null;
  if (doc && !isLivePost(doc)) return { ok: true, doc: null };
  return { ok: true, doc };
}

/** Draft preview only. Never cached and never reachable from a public render. */
export async function findDraftPostBySlug(
  slug: string,
): Promise<LivePostBySlugResult> {
  if (!canQueryCms()) return { ok: true, doc: null };
  try {
    const payload = await getPayload({ config });
    const query = publicPostQuery({
      draft: true,
      where: {
        or: [{ slug: { equals: slug } }, { path: { equals: `/blog/${slug}` } }],
      },
    });
    const result = await payload.find({
      collection: "posts",
      depth: 1,
      draft: true,
      overrideAccess: true,
      limit: 5,
      where: query.where,
    });
    const doc = result.docs.find((item) => item.slug === slug) ?? result.docs[0] ?? null;
    return { ok: true, doc };
  } catch (error) {
    console.error("[cms] draft post query failed", error);
    return { ok: false, error };
  }
}

export async function findLivePostSlugs(): Promise<LivePostSlugsResult> {
  const result = await findLivePosts({ depth: 0, limit: 1000 });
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
