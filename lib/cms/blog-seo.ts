import type { Metadata } from "next";
import { blogTitleKey } from "@/lib/blog-list";
import type { JsonLdSchema } from "@/components/page/JsonLd";
import { SITE_URL } from "@/lib/site";
import { publicPath } from "@/lib/cms/urls";

export type ListedBlogRef = {
  title: string;
  slug: string;
};

export type CmsBlogSeoFields = {
  slug: string;
  title?: string | null;
  h1?: string | null;
  excerpt?: string | null;
  bodyHtml?: string | null;
  publishDate?: string | null;
  dateModified?: string | null;
  coverImageUrl?: string | null;
  coverImageAlt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  metaImageUrl?: string | null;
};

export type CmsBlogSeo = {
  /** Document `<title>` and Open Graph title. Payload meta.title wins. */
  title: string;
  /** Article headline. The visible H1, matching Ranked JSON-LD. */
  headline: string;
  description: string;
  /** Public path with a trailing slash. */
  canonicalPath: string;
  image?: string;
  imageAlt: string;
  duplicateOf: string | null;
  publishDate?: string;
  dateModified?: string;
};

function imageUrl(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object" && "url" in value) {
    const url = (value as { url?: unknown }).url;
    if (typeof url === "string" && url.trim()) return url.trim();
  }
  return null;
}

export function cmsBlogSeoFields(doc: {
  slug?: string | null;
  title?: string | null;
  h1?: string | null;
  excerpt?: string | null;
  bodyHtml?: string | null;
  publishDate?: string | null;
  dateModified?: string | null;
  coverImageUrl?: string | null;
  coverImageAlt?: string | null;
  canonicalUrl?: string | null;
  meta?: {
    title?: string | null;
    description?: string | null;
    canonicalUrl?: string | null;
    image?: unknown;
  } | null;
}): CmsBlogSeoFields {
  return {
    slug: doc.slug ?? "",
    title: doc.title,
    h1: doc.h1,
    excerpt: doc.excerpt,
    bodyHtml: doc.bodyHtml,
    publishDate: doc.publishDate,
    dateModified: doc.dateModified,
    coverImageUrl: doc.coverImageUrl,
    coverImageAlt: doc.coverImageAlt,
    metaTitle: doc.meta?.title,
    metaDescription: doc.meta?.description,
    canonicalUrl: doc.meta?.canonicalUrl || doc.canonicalUrl,
    metaImageUrl: imageUrl(doc.meta?.image),
  };
}

function text(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

/** First `<p>` in CMS HTML, used when the excerpt is empty. */
export function firstParagraph(html: string | null | undefined): string {
  if (!html) return "";
  const match = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
  const raw = match?.[1] ?? "";
  return text(raw.replace(/<[^>]+>/g, " "));
}

/**
 * Same title key the blog index uses. Returns the listed Ranked/local slug
 * when this CMS post is the duplicate card, not the one the index keeps.
 */
export function listedSlugForDuplicateTitle(
  title: string,
  slug: string,
  listed: ListedBlogRef[],
): string | null {
  const key = blogTitleKey(title);
  if (!key) return null;
  const match = listed.find(
    (post) => post.slug !== slug && blogTitleKey(post.title) === key,
  );
  return match?.slug ?? null;
}

function storedCanonicalPath(value: string | null | undefined): string | null {
  const raw = text(value);
  if (!raw) return null;
  if (raw.startsWith("/")) return publicPath(raw);
  try {
    const url = new URL(raw);
    if (!url.pathname.startsWith("/blog/")) return null;
    return publicPath(url.pathname);
  } catch {
    return null;
  }
}

/**
 * Local and Ranked posts put `post.title` in `metadata.title` with no extra
 * suffix. CMS posts do the same unless Payload meta.title is set.
 * A title match against the blog index canonicalizes to that listed slug.
 */
export function resolveCmsBlogSeo(
  post: CmsBlogSeoFields,
  listed: ListedBlogRef[],
): CmsBlogSeo {
  const documentTitle = text(post.title) || text(post.h1) || post.slug;
  const title = text(post.metaTitle) || documentTitle;
  const headline = text(post.h1) || documentTitle;
  const description =
    text(post.metaDescription) || text(post.excerpt) || firstParagraph(post.bodyHtml) || title;
  const duplicateOf = listedSlugForDuplicateTitle(documentTitle, post.slug, listed);
  const canonicalPath = duplicateOf
    ? publicPath(`/blog/${duplicateOf}`)
    : storedCanonicalPath(post.canonicalUrl) ?? publicPath(`/blog/${post.slug}`);
  const image = text(post.metaImageUrl) || text(post.coverImageUrl) || undefined;
  const publishDate = text(post.publishDate) || undefined;
  const dateModified = text(post.dateModified) || publishDate;
  return {
    title,
    headline,
    description,
    canonicalPath,
    image,
    imageAlt: text(post.coverImageAlt) || text(post.title) || title,
    duplicateOf,
    publishDate,
    dateModified,
  };
}

export function cmsBlogMetadata(seo: CmsBlogSeo): Metadata {
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonicalPath },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonicalPath,
      type: "article",
      ...(seo.publishDate ? { publishedTime: seo.publishDate } : {}),
      ...(seo.dateModified ? { modifiedTime: seo.dateModified } : {}),
      ...(seo.image ? { images: [{ url: seo.image, alt: seo.imageAlt }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      ...(seo.image ? { images: [seo.image] } : {}),
    },
  };
}

/** After CMS meta overlay, a duplicate still canonicalizes to the listed slug. */
export function withListedCanonical(metadata: Metadata, canonicalPath: string): Metadata {
  const openGraph =
    metadata.openGraph && typeof metadata.openGraph === "object" ? metadata.openGraph : {};
  return {
    ...metadata,
    alternates: { ...metadata.alternates, canonical: canonicalPath },
    openGraph: { ...openGraph, url: canonicalPath },
  };
}

export function cmsBlogJsonLd(seo: CmsBlogSeo): JsonLdSchema {
  const url = `${SITE_URL}${seo.canonicalPath}`;
  const image = seo.image
    ? seo.image.startsWith("http")
      ? seo.image
      : `${SITE_URL}${seo.image.startsWith("/") ? seo.image : `/${seo.image}`}`
    : undefined;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      isPartOf: { "@id": url },
      headline: seo.headline,
      description: seo.description,
      ...(seo.publishDate ? { datePublished: seo.publishDate } : {}),
      ...(seo.dateModified ? { dateModified: seo.dateModified } : {}),
      mainEntityOfPage: { "@id": url },
      publisher: { "@id": `${SITE_URL}/#organization` },
      ...(image ? { image: { "@id": `${url}#primaryimage` } } : {}),
      inLanguage: "en-US",
    },
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: seo.title,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      description: seo.description,
      breadcrumb: { "@id": `${url}#breadcrumb` },
      inLanguage: "en-US",
    },
  ];
  if (image) {
    graph.push({
      "@type": "ImageObject",
      inLanguage: "en-US",
      "@id": `${url}#primaryimage`,
      url: image,
      contentUrl: image,
      caption: seo.imageAlt,
    });
  }
  graph.push({
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog/` },
      { "@type": "ListItem", position: 3, name: seo.title },
    ],
  });
  return graph;
}
