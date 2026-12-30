import type { Post } from "@/payload-types";
import { RenderRoutedContent } from "@/components/cms/RenderRoutedContent";
import { JsonLd } from "@/components/page/JsonLd";
import {
  cmsBlogJsonLd,
  cmsBlogSeoFields,
  resolveCmsBlogSeo,
} from "@/lib/cms/blog-seo";
import type { RoutedDoc } from "@/lib/cms/query";
import { getPublishedBlogPosts } from "@/lib/ranked/posts";

export async function CmsBlogPostContent({ post }: { post: Post }) {
  const listed = await getPublishedBlogPosts().catch(() => []);
  const seo = resolveCmsBlogSeo(cmsBlogSeoFields(post), listed);
  return (
    <>
      <JsonLd schema={cmsBlogJsonLd(seo)} />
      <RenderRoutedContent
        doc={post as unknown as RoutedDoc}
        collection="posts"
      />
    </>
  );
}
