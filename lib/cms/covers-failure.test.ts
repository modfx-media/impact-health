import assert from "node:assert/strict";
import test from "node:test";
import { applyCmsCoverImages } from "./covers";

test("cover-image query failure throws instead of returning posts unchanged from an empty map", async () => {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "postgresql://invalid:invalid@127.0.0.1:1/none";

  await assert.rejects(() =>
    applyCmsCoverImages([
      {
        slug: "example",
        title: "Example",
        metaDescription: "Example",
        h1: "Example",
        publishDate: "2026-01-01",
        intro: "Example",
        coverImage: "/images/blog/example.png",
        coverAlt: "Example",
        sections: [],
        cta: { href: "/contact-us/", label: "Contact" },
      },
    ]),
  );

  if (previous === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previous;
});
