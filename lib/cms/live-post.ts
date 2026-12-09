import type { Where } from "payload";

/** Public posts are `_status: published` and have no date or a date that is already due. */
export function publishDateIsDueWhere(now = new Date()): Where {
  return {
    or: [
      { publishDate: { exists: false } },
      { publishDate: { less_than_equal: now.toISOString() } },
    ],
  };
}

export function livePostWhere(now = new Date()): Where {
  return {
    and: [{ _status: { equals: "published" } }, publishDateIsDueWhere(now)],
  };
}

export function andWhere(where: Where | undefined, extra: Where): Where {
  if (!where) return extra;
  return { and: [where, extra] };
}

/**
 * Public reads must not use draft or overrideAccess.
 * Draft mode is the only caller that may pass `draft: true`.
 */
export function publicPostQuery(options: {
  draft?: boolean;
  where?: Where;
  now?: Date;
}): { draft: boolean; overrideAccess: boolean; where?: Where } {
  if (options.draft) {
    return {
      draft: true,
      overrideAccess: true,
      where: options.where,
    };
  }
  return {
    draft: false,
    overrideAccess: false,
    where: andWhere(options.where, livePostWhere(options.now)),
  };
}

type LivePostFields = {
  _status?: string | null;
  publishDate?: string | Date | null;
};

export function isLivePost(post: LivePostFields, now = new Date()): boolean {
  if (post._status !== "published") return false;
  if (post.publishDate == null || post.publishDate === "") return true;
  const time =
    post.publishDate instanceof Date
      ? post.publishDate.getTime()
      : new Date(post.publishDate).getTime();
  if (Number.isNaN(time)) return false;
  return time <= now.getTime();
}

export function blogSlugFromPost(doc: {
  slug?: string | null;
  path?: string | null;
}): string | null {
  if (typeof doc.slug === "string" && doc.slug.trim()) return doc.slug.trim();
  if (typeof doc.path !== "string") return null;
  const match = doc.path.match(/\/blog\/([^/]+)\/?$/);
  return match?.[1] ?? null;
}

/** Listing, the post URL, and both sitemaps. Paths match the route files (no trailing slash). */
export function postRevalidatePaths(doc: unknown, previous?: unknown): string[] {
  const paths = new Set<string>(["/blog", "/sitemap.xml", "/sitemap"]);
  for (const entry of [doc, previous]) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as { slug?: unknown; path?: unknown };
    if (typeof record.slug === "string" && record.slug.trim()) {
      paths.add(`/blog/${record.slug.trim()}`);
    }
    if (typeof record.path === "string" && record.path.startsWith("/")) {
      const path = record.path.length > 1 ? record.path.replace(/\/+$/, "") : record.path;
      if (path) paths.add(path);
    }
  }
  return [...paths];
}

export function isDatabaseTimeout(error: unknown): boolean {
  return /timeout|timed out|etimedout|econnreset|econnrefused|econnaborted|eai_again|enotfound|socket hang up|connection terminated|connection closed|connection error|fetch failed|canceling statement|query_wait_timeout|remaining connection slots|too many clients|error connecting to database|57014|53300|0800[016]/i.test(
    errorText(error),
  );
}

function errorText(error: unknown): string {
  const parts: string[] = [];
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && !seen.has(current) && parts.length < 8) {
    seen.add(current);
    if (current instanceof Error) {
      parts.push(current.name, current.message);
      current = current.cause;
      continue;
    }
    parts.push(String(current));
    break;
  }
  return parts.join(" ");
}
