import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from "payload";
import { revalidatePath } from "next/cache";
import { postRevalidatePaths } from "@/lib/cms/live-post";

function revalidatePostDocs(doc: unknown, previous?: unknown) {
  for (const path of postRevalidatePaths(doc, previous)) {
    try {
      revalidatePath(path);
    } catch (error) {
      console.error("[cms] revalidatePath", path, error);
    }
  }
}

export const revalidatePostAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
}) => {
  try {
    revalidatePostDocs(doc, previousDoc);
  } catch (error) {
    console.error("[cms] post afterChange revalidate", error);
  }
  return doc;
};

export const revalidatePostAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  try {
    revalidatePostDocs(doc);
  } catch (error) {
    console.error("[cms] post afterDelete revalidate", error);
  }
  return doc;
};
