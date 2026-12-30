import type { Post } from "@/payload-types";
import { REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { findLivePosts } from "@/lib/cms/query-live-posts";
import { withReadFallback } from "@/lib/cms/read-fallback";

export type CmsListedPost = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  date: string;
  path: string;
};

function mediaUrl(value: unknown): string {
  if (value && typeof value === "object" && "url" in value) {
    const url = (value as { url?: unknown }).url;
    return typeof url === "string" ? url : "";
  }
  return "";
}

function mapListedPosts(docs: Post[]): CmsListedPost[] {
  return docs
    .map((doc) => {
      const slug = String(doc.slug ?? "").replace(/^\/+|\/+$/g, "");
      return {
        slug,
        title: String(doc.title ?? doc.h1 ?? slug),
        excerpt: String(doc.excerpt ?? doc.meta?.description ?? ""),
        image: String(doc.coverImageUrl || mediaUrl(doc.meta?.image) || ""),
        imageAlt: String(doc.coverImageAlt ?? doc.title ?? ""),
        date: String(doc.publishDate ?? doc.createdAt ?? ""),
        path: String(doc.path || `/blog/${slug}`),
      };
    })
    .filter((p) => p.slug && !REMOVED_BLOG_SLUGS.has(p.slug));
}

/**
 * Live CMS posts for the public blog listing, read from the published cache.
 * A database failure throws so ISR cannot store a listing that dropped CMS cards.
 */
export async function getCmsPublishedPosts(): Promise<CmsListedPost[]> {
  const result = await findLivePosts({
    depth: 1,
    limit: 500,
    sort: "-publishDate",
  });
  if (!result.ok) {
    throw result.error instanceof Error
      ? result.error
      : new Error("CMS posts query failed");
  }
  return mapListedPosts(result.docs);
}

/** Page callers: designed empty CMS cards, uncached, when the DB read fails. */
export async function getCmsPublishedPostsOrFallback(): Promise<CmsListedPost[]> {
  return withReadFallback(() => getCmsPublishedPosts(), [], "cms-posts");
}
