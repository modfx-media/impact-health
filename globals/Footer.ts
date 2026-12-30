import type { GlobalConfig } from "payload";
import { authenticated, anyone } from "@/lib/cms/access";
import { cmsGlobalAfterChange } from "@/lib/cms/revalidate";

export const Footer: GlobalConfig = {
  slug: "footer",
  hooks: {
    afterChange: [cmsGlobalAfterChange],
  },
  access: {
    read: anyone,
    update: authenticated,
  },
  fields: [
    { name: "logoUrl", type: "text" },
    { name: "tagline", type: "textarea" },
    {
      name: "columns",
      type: "array",
      fields: [
        { name: "heading", type: "text" },
        {
          name: "links",
          type: "array",
          fields: [
            { name: "label", type: "text" },
            { name: "href", type: "text" },
          ],
        },
      ],
    },
  ],
};
