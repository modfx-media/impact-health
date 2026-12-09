import { draftMode } from "next/headers";
import { REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { findLivePosts } from "@/lib/cms/query-live-posts";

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

/**
 * Live CMS posts for the public blog listing. Draft reads happen only in
 * draft mode. A database timeout returns no CMS cards and leaves the page up.
 */
export async function getCmsPublishedPosts(options?: {
  draft?: boolean;
}): Promise<CmsListedPost[]> {
  let draft = options?.draft === true;
  if (options?.draft === undefined) {
    try {
      draft = (await draftMode()).isEnabled;
    } catch (error) {
      console.error("[cms] draftMode", error);
      draft = false;
    }
  }
  const result = await findLivePosts({
    draft,
    depth: 1,
    limit: 500,
    sort: "-publishDate",
  });
  if (!result.ok) return [];
  return result.docs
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
