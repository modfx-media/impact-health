import {
  getRankedContentDetail,
  isRankedConfigured,
  listRankedContent,
} from "./client";
import { ensureUniqueCoverImages, getRankedCoverImage } from "./cover";
import { fetchGoogleDocHtml } from "./google-doc";
import {
  ensureUniquePublishDates,
  htmlToBlogPost,
  isBlogContentType,
  isRankedPostLive,
  publishDateFromRanked,
  slugFromTitle,
} from "./html-to-post";
import { applyCmsCoverImages } from "@/lib/cms/covers";
import { withReadFallback } from "@/lib/cms/read-fallback";
import { REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { getLocalBlogPosts } from "./local-posts";
import type {
  BlogPostData,
  RankedContentDetail,
  RankedContentListItem,
} from "./types";

async function resolveArticleHtml(
  item: RankedContentListItem,
  detail: RankedContentDetail | null,
): Promise<string | null> {
  const fromRanked = detail?.content_body?.trim();
  if (fromRanked) return fromRanked;

  const docUrl =
    detail?.document_url ||
    detail?.source_url ||
    item.document_url ||
    item.source_url;
  return fetchGoogleDocHtml(docUrl);
}

function relatedFromLocal(
  excludeSlug: string,
): { title: string; slug: string }[] {
  return [...getLocalBlogPosts()]
    .sort((a, b) => b.publishDate.localeCompare(a.publishDate))
    .filter((p) => p.slug !== excludeSlug)
    .slice(0, 3)
    .map((p) => ({ title: p.h1, slug: p.slug }));
}

function uniqueSlug(
  title: string,
  contentId: string,
  taken: Set<string>,
): string {
  const base = slugFromTitle(title);
  if (!taken.has(base)) return base;

  const withId = `${base}-${contentId.slice(0, 8)}`;
  if (!taken.has(withId)) return withId;

  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

export async function getLiveRankedBlogPosts(
  projectId?: string,
  opts: { generateCovers?: boolean; generateForSlug?: string } = {},
): Promise<BlogPostData[]> {
  if (!isRankedConfigured() && !projectId) return [];

  const id = projectId || process.env.RANKED_PROJECT_ID;
  if (!process.env.RANKED_API_KEY || !id) return [];

  const items = await listRankedContent(id);
  const candidates = items
    .filter(
      (item) =>
        isBlogContentType(item.content_type) &&
        isRankedPostLive(item.status, item.scheduled_date),
    )
    .sort((a, b) => {
      const da = publishDateFromRanked(a.scheduled_date, a.created_at);
      const db = publishDateFromRanked(b.scheduled_date, b.created_at);
      return db.localeCompare(da) || a.title.localeCompare(b.title);
    });

  const local = getLocalBlogPosts();
  const localSlugs = new Set(local.map((p) => p.slug));
  const taken = new Set(localSlugs);
  const reservedCovers = new Set(local.map((p) => p.coverImage));

  const resolved = await Promise.all(
    candidates.map(async (item) => {
      const detail = await getRankedContentDetail(item.id, id);
      const html = await resolveArticleHtml(item, detail);
      if (!html) return null;
      return { source: detail ?? item, html };
    }),
  );

  const posts: BlogPostData[] = [];

  for (const row of resolved) {
    if (!row) continue;
    const { source, html } = row;
    // Skip Ranked content that duplicates an already-published local post
    // (same title -> same base slug). Without this, the Ranked pipeline's
    // independently-published version would get a disambiguated slug (e.g.
    // "-502960e0" suffix) and show up as a second, duplicate card instead
    // of being treated as the same article.
    if (localSlugs.has(slugFromTitle(source.title))) continue;
    const slug = uniqueSlug(source.title, source.id, taken);
    const post = htmlToBlogPost({
      title: source.title,
      html,
      description: source.description,
      publishDate: publishDateFromRanked(
        source.scheduled_date,
        source.created_at,
      ),
      slug,
      coverImage: source.featured_image_url,
    });
    if (!post) {
      throw new Error(`[ranked] article HTML could not be parsed for ${source.id}`);
    }

    post.coverImage = await getRankedCoverImage({
      contentId: source.id,
      title: source.title,
      slug,
      generate:
        Boolean(opts.generateCovers) || opts.generateForSlug === slug,
      reservedUrls: reservedCovers,
    });
    post.coverAlt = `${source.title} cover`;
    post.relatedPosts = relatedFromLocal(slug);
    posts.push(post);
    taken.add(slug);
  }

  return ensureUniquePublishDates(ensureUniqueCoverImages(posts));
}

export async function getLiveRankedBlogPost(
  slug: string,
): Promise<BlogPostData | undefined> {
  const posts = await getLiveRankedBlogPosts(undefined, {
    generateForSlug: slug,
  });
  return posts.find((p) => p.slug === slug);
}

export async function getPublishedBlogPost(
  slug: string,
): Promise<BlogPostData | undefined> {
  const posts = await getPublishedBlogPosts();
  return posts.find((p) => p.slug === slug);
}

function localPublishedBlogPosts(): BlogPostData[] {
  const local = getLocalBlogPosts();
  const uniqued = ensureUniquePublishDates(ensureUniqueCoverImages(local));
  return uniqued.filter((post) => !REMOVED_BLOG_SLUGS.has(post.slug));
}

export async function getPublishedBlogPosts(): Promise<BlogPostData[]> {
  const local = getLocalBlogPosts();
  const ranked = await getLiveRankedBlogPosts();
  const taken = new Set(local.map((p) => p.slug));
  const merged = [...local, ...ranked.filter((p) => !taken.has(p.slug))];
  const uniqued = ensureUniquePublishDates(ensureUniqueCoverImages(merged));
  const visible = uniqued.filter((post) => !REMOVED_BLOG_SLUGS.has(post.slug));
  return applyCmsCoverImages(visible);
}

/** Page callers: local compiled posts, uncached, when Ranked, Docs, Blob, or CMS covers fail. */
export async function getPublishedBlogPostsOrFallback(): Promise<BlogPostData[]> {
  return withReadFallback(
    () => getPublishedBlogPosts(),
    localPublishedBlogPosts(),
    "ranked-posts",
  );
}

export async function getPublishedBlogSlugs(): Promise<string[]> {
  const posts = await getPublishedBlogPosts();
  return posts.map((p) => p.slug);
}

export function getLocalPublishedBlogSlugs(): string[] {
  return localPublishedBlogPosts().map((post) => post.slug);
}

export function getLocalPublishedBlogPosts(): BlogPostData[] {
  return localPublishedBlogPosts();
}
