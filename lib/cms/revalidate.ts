import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from "payload";
import { revalidatePath, revalidateTag } from "next/cache";
import { CMS_CACHE_TAG, cmsCollectionTag } from "@/lib/cms/cache";
import { postRevalidatePaths } from "@/lib/cms/live-post";
import { normalizeCmsPath } from "@/lib/cms/urls";

function attempt(label: string, run: () => void) {
  try {
    run();
  } catch (error) {
    console.error("[cms] revalidate", label, error);
  }
}

function pathsForDocs(collection: string, docs: unknown[]): string[] {
  if (collection === "posts") {
    return postRevalidatePaths(docs[0], docs[1]);
  }
  const paths = new Set<string>();
  for (const doc of docs) {
    if (!doc || typeof doc !== "object") continue;
    const path = (doc as { path?: unknown }).path;
    const cmsPath = typeof path === "string" ? normalizeCmsPath(path) : null;
    if (cmsPath) paths.add(cmsPath);
  }
  return [...paths];
}

export function revalidateCmsCollection(collection: string, docs: unknown[]) {
  attempt("tag", () => revalidateTag(CMS_CACHE_TAG, "max"));
  attempt("collection tag", () => revalidateTag(cmsCollectionTag(collection), "max"));
  for (const path of pathsForDocs(collection, docs)) {
    attempt(path, () => revalidatePath(path));
  }
}

export function cmsAfterChange(collection: string): CollectionAfterChangeHook {
  return ({ doc, previousDoc, context }) => {
    if (context.disableRevalidate) return doc;
    try {
      revalidateCmsCollection(collection, [doc, previousDoc]);
    } catch (error) {
      console.error("[cms] afterChange revalidate", collection, error);
    }
    return doc;
  };
}

export function cmsAfterDelete(collection: string): CollectionAfterDeleteHook {
  return ({ doc, context }) => {
    if (context.disableRevalidate) return doc;
    try {
      revalidateCmsCollection(collection, [doc]);
    } catch (error) {
      console.error("[cms] afterDelete revalidate", collection, error);
    }
    return doc;
  };
}

export const cmsGlobalAfterChange: GlobalAfterChangeHook = ({ doc, context }) => {
  if (context.disableRevalidate) return doc;
  attempt("tag", () => revalidateTag(CMS_CACHE_TAG, "max"));
  attempt("layout", () => revalidatePath("/", "layout"));
  return doc;
};
