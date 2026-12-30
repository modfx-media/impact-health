import { NextResponse, type NextRequest } from "next/server";

const DRAFT_MODE_COOKIE = "__prerender_bypass";

/**
 * Draft mode bypasses every cache for the request that carries it, which
 * would make each public page dynamic for an editor. Route those requests to
 * the draft route instead. `cms_draft=off` lets the designed page render from
 * the cache again.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(DRAFT_MODE_COOKIE)) return NextResponse.next();
  if (request.nextUrl.searchParams.get("cms_draft") === "off") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/next/draft${request.nextUrl.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!admin(?:/|$)|api(?:/|$)|next(?:/|$)|_next(?:/|$)|.*\\.[^/]+$).*)",
  ],
};
