import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { CmsBlogPostContent } from "@/components/blog/CmsBlogPostContent";
import { LivePreviewListener } from "@/components/cms/LivePreviewListener";
import { REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { findDraftPostBySlug } from "@/lib/cms/query-live-posts";
import { normalizeCmsPath, publicPath } from "@/lib/cms/urls";
import { getPublishedBlogPost } from "@/lib/ranked/posts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Reached only through `proxy.ts` for requests that carry the draft-mode
 * cookie. Public URLs keep their cached pages; this route renders the draft
 * or sends the visitor to the designed page with `cms_draft=off`.
 */
export default async function DraftPreviewPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const cmsPath = normalizeCmsPath(`/${path.join("/")}`);
  if (!cmsPath) redirect("/?cms_draft=off");

  const designedUrl = `${publicPath(cmsPath)}?cms_draft=off`;
  const draft = await draftMode();
  if (!draft.isEnabled) redirect(designedUrl);

  const blog = /^\/blog\/([^/]+)$/.exec(cmsPath);
  if (!blog) redirect(designedUrl);

  const slug = blog[1];
  if (REMOVED_BLOG_SLUGS.has(slug)) redirect(designedUrl);
  if (await getPublishedBlogPost(slug)) redirect(designedUrl);

  const loaded = await findDraftPostBySlug(slug);
  if (!loaded.ok) throw loaded.error;
  if (!loaded.doc) redirect(designedUrl);

  return (
    <>
      <LivePreviewListener />
      <CmsBlogPostContent post={loaded.doc} />
    </>
  );
}
