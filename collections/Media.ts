import type { CollectionConfig } from "payload";
import { anyone, authenticated } from "@/lib/cms/access";
import { cmsAfterChange, cmsAfterDelete } from "@/lib/cms/revalidate";

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: authenticated,
    delete: authenticated,
    read: anyone,
    update: authenticated,
  },
  fields: [
    {
      name: "alt",
      type: "text",
    },
  ],
  hooks: {
    afterChange: [cmsAfterChange("media")],
    afterDelete: [cmsAfterDelete("media")],
  },
  upload: {
    staticDir: "media",
    mimeTypes: ["image/*", "application/pdf"],
  },
};
