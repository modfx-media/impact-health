import type { ReactNode } from "react";
import { queryRoutedContentByPath } from "@/lib/cms/query";
import {
  hasDesignedRoute,
  selectCmsRouteView,
} from "@/lib/cms/route-view";
import { RenderRoutedContent } from "@/components/cms/RenderRoutedContent";

/**
 * Designed UI stays as children. CMS supplies meta through generateMetadata
 * and does not replace a route that already has a designed component, even
 * when the published doc has a body. CMS blocks render only for a URL with
 * no designed component and a layout that actually has blocks.
 *
 * Public renders never read draft content. Draft preview is served by the
 * `/next/draft` route, so this component stays cacheable.
 */
export async function CMSRoute({
  path,
  children,
}: {
  path: string;
  children: ReactNode;
}) {
  const routed = await queryRoutedContentByPath(path);

  const status = routed?.doc._status;
  const view = selectCmsRouteView({
    routed: routed
      ? {
          collection: routed.collection,
          doc: {
            _status: typeof status === "string" ? status : null,
            layout: routed.doc.layout,
          },
        }
      : null,
    draft: false,
    hasDesignedComponent: hasDesignedRoute(children),
  });

  if (view === "cms" && routed) {
    return <RenderRoutedContent doc={routed.doc} collection={routed.collection} />;
  }

  return children;
}
