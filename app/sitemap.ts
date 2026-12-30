import type { MetadataRoute } from "next";
import { getLocalPublishedBlogPosts, getPublishedBlogPosts } from "@/lib/ranked/posts";
import { REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { listedSlugForDuplicateTitle } from "@/lib/cms/blog-seo";
import { getCmsPublishedPosts } from "@/lib/cms/listed-posts";
import { isNextProductionBuild } from "@/lib/cms/read-fallback";
import { staffMembers } from "@/lib/staff-data";
import { SITE_URL } from "@/lib/site";
import {
  AREAS_WE_SERVE_ENABLED,
  AREAS_WE_SERVE_PILOT_MODE,
  PILOT_COMBOS,
  PILOT_LOCATION_SLUGS,
  shouldNoindexArea,
} from "@/lib/areas-we-serve/config";
import { areaLocations } from "@/lib/areas-we-serve/locations";
import { areaTopics } from "@/lib/areas-we-serve/topics";
import { staticCmsPaths } from "@/lib/cms/url-manifest";
import { publicPath } from "@/lib/cms/urls";
import {
  cmsSitemapExclusions,
  cmsSitemapLastModified,
} from "@/lib/cms/sitemap-exclusions";


export const revalidate = 3600;
const BASE_URL = SITE_URL;

function safeSitemapDate(value: string, preferred?: Date): Date {
  if (preferred && !Number.isNaN(preferred.getTime())) return preferred;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function buildSitemap(options: {
  publishedPosts: Awaited<ReturnType<typeof getPublishedBlogPosts>>;
  cmsPosts: Awaited<ReturnType<typeof getCmsPublishedPosts>>;
  excluded: Set<string>;
  cmsDates: Map<string, Date>;
}): Promise<MetadataRoute.Sitemap> {
  const { publishedPosts, cmsPosts, excluded, cmsDates } = options;

  const staticEntries: MetadataRoute.Sitemap = staticCmsPaths
    .map((cmsPath) => publicPath(cmsPath))
    .filter((path) => !excluded.has(path))
    .map((path) => ({
      url: `${BASE_URL}${path}`,
      lastModified: cmsDates.get(path) ?? new Date(),
    }));

  const blogEntries: MetadataRoute.Sitemap = publishedPosts
    .filter((post) => !excluded.has(`/blog/${post.slug}/`))
    .map((post) => {
      const path = `/blog/${post.slug}/`;
      return {
        url: `${BASE_URL}${path}`,
        lastModified: safeSitemapDate(post.publishDate, cmsDates.get(path)),
      };
    });

  const seenBlogUrls = new Set(blogEntries.map((entry) => entry.url));
  for (const post of cmsPosts) {
    if (!post.slug || REMOVED_BLOG_SLUGS.has(post.slug)) continue;
    if (listedSlugForDuplicateTitle(post.title, post.slug, publishedPosts)) continue;
    const path = publicPath(post.path || `/blog/${post.slug}`);
    if (excluded.has(path)) continue;
    const url = `${BASE_URL}${path}`;
    if (seenBlogUrls.has(url)) continue;
    seenBlogUrls.add(url);
    const dated = safeSitemapDate(post.date, cmsDates.get(path));
    blogEntries.push({ url, lastModified: dated });
  }

  const staffEntries: MetadataRoute.Sitemap = staffMembers
    .filter((member) => !excluded.has(`/staff/${member.slug}/`))
    .map((member) => {
      const path = `/staff/${member.slug}/`;
      return {
        url: `${BASE_URL}${path}`,
        lastModified: cmsDates.get(path) ?? new Date(),
      };
    });

  const areasWeServeEntries: MetadataRoute.Sitemap = AREAS_WE_SERVE_ENABLED
    ? AREAS_WE_SERVE_PILOT_MODE
      ? [
          { url: `${BASE_URL}/areas-we-serve/`, lastModified: new Date() },
          ...PILOT_LOCATION_SLUGS.map((slug) => ({
            url: `${BASE_URL}/areas-we-serve/${slug}/`,
            lastModified: new Date(),
          })),
          ...PILOT_COMBOS.map(({ location, topic }) => ({
            url: `${BASE_URL}/areas-we-serve/${location}/${topic}/`,
            lastModified: new Date(),
          })),
        ].filter((entry) => {
          const path = entry.url.replace(BASE_URL, "");
          return !excluded.has(path);
        })
      : [
          { url: `${BASE_URL}/areas-we-serve/`, lastModified: new Date() },
          ...areaLocations.map((location) => ({
            url: `${BASE_URL}/areas-we-serve/${location.slug}/`,
            lastModified: new Date(),
          })),
          ...areaLocations.flatMap((location) =>
            areaTopics
              .filter(() => !shouldNoindexArea(location))
              .map((topic) => ({
                url: `${BASE_URL}/areas-we-serve/${location.slug}/${topic.slug}/`,
                lastModified: new Date(),
              })),
          ),
        ].filter((entry) => {
          const path = entry.url.replace(BASE_URL, "");
          return !excluded.has(path);
        })
    : [];

  return [...staticEntries, ...blogEntries, ...staffEntries, ...areasWeServeEntries];
}

async function strictSitemap(): Promise<MetadataRoute.Sitemap> {
  const [excluded, cmsDates, publishedPosts, cmsPosts] = await Promise.all([
    cmsSitemapExclusions(),
    cmsSitemapLastModified(),
    getPublishedBlogPosts(),
    getCmsPublishedPosts(),
  ]);
  return buildSitemap({ publishedPosts, cmsPosts, excluded, cmsDates });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    return await strictSitemap();
  } catch (error) {
    // Runtime regeneration must fail so Next keeps the previous sitemap.
    // A build with an unreachable CMS or Ranked API may emit the designed
    // static URL list; the route revalidate and on-demand hooks refresh it.
    if (!isNextProductionBuild()) throw error;
    console.error("[sitemap] build fallback", error);
    return buildSitemap({
      publishedPosts: getLocalPublishedBlogPosts(),
      cmsPosts: [],
      excluded: new Set<string>(),
      cmsDates: new Map<string, Date>(),
    });
  }
}
