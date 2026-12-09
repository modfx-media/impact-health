import assert from "node:assert/strict";
import test from "node:test";
import {
  cmsBlogMetadata,
  firstParagraph,
  listedSlugForDuplicateTitle,
  resolveCmsBlogSeo,
  withListedCanonical,
} from "./blog-seo";

const listed = [
  {
    slug: "can-hormone-therapy-help-with-winter-fatigue-and-weight-changes",
    title: "Can Hormone Therapy Help with Winter Fatigue and Weight Changes",
  },
  {
    slug: "comparing-regenerative-medicine-and-surgery-for-joint-pain-relief",
    title: "Comparing Regenerative Medicine and Surgery for Joint Pain Relief",
  },
];

test("a CMS twin canonicalizes to the slug the blog index keeps", () => {
  const seo = resolveCmsBlogSeo(
    {
      slug: "winter-fatigue-weight-changes-hormone-therapy",
      title: "Can Hormone Therapy Help with Winter Fatigue and Weight Changes",
      h1: "Can Hormone Therapy Help with Winter Fatigue and Weight Changes",
      excerpt:
        "Learn how hormone therapy in Westerville, Ohio may help address winter fatigue, weight changes, and hormonal imbalances with personalized care options.",
      publishDate: "2026-12-07T12:00:00.000Z",
    },
    listed,
  );
  assert.equal(seo.duplicateOf, listed[0].slug);
  assert.equal(
    seo.canonicalPath,
    "/blog/can-hormone-therapy-help-with-winter-fatigue-and-weight-changes/",
  );
  assert.equal(seo.title, listed[0].title);
  assert.equal(
    seo.description,
    "Learn how hormone therapy in Westerville, Ohio may help address winter fatigue, weight changes, and hormonal imbalances with personalized care options.",
  );
  const metadata = withListedCanonical(cmsBlogMetadata(seo), seo.canonicalPath);
  assert.equal(metadata.alternates?.canonical, seo.canonicalPath);
  assert.equal(
    metadata.openGraph && "url" in metadata.openGraph ? metadata.openGraph.url : null,
    seo.canonicalPath,
  );
});

test("Payload meta title and the stored canonical stay on the surgery comparison", () => {
  const seo = resolveCmsBlogSeo(
    {
      slug: "regenerative-medicine-vs-surgery-for-joint-pain-relief",
      title: "Comparing Regenerative Medicine and Surgery for Joint Pain Relief",
      h1: "Comparing Regenerative Medicine and Surgery for Joint Pain Relief",
      excerpt: "Weighing regenerative medicine against surgery for joint pain relief—what to consider before deciding.",
      metaTitle: "Regenerative Options Vs Surgery for Joint Pain Relief",
      metaDescription:
        "Learn how regenerative medicine in Westerville, OH compares to surgery for joint pain relief, including benefits, risks, and recovery factors.",
      canonicalUrl: "/blog/comparing-regenerative-medicine-and-surgery-for-joint-pain-relief/",
    },
    listed,
  );
  assert.equal(seo.title, "Regenerative Options Vs Surgery for Joint Pain Relief");
  assert.equal(
    seo.description,
    "Learn how regenerative medicine in Westerville, OH compares to surgery for joint pain relief, including benefits, risks, and recovery factors.",
  );
  assert.equal(
    seo.canonicalPath,
    "/blog/comparing-regenerative-medicine-and-surgery-for-joint-pain-relief/",
  );
});

test("a CMS post with no listed twin uses its own title, excerpt, and canonical", () => {
  const seo = resolveCmsBlogSeo(
    {
      slug: "new-clinic-note",
      title: "A Note From the Clinic",
      excerpt: "What to expect at your first visit.",
    },
    listed,
  );
  assert.equal(seo.duplicateOf, null);
  assert.equal(seo.title, "A Note From the Clinic");
  assert.equal(seo.description, "What to expect at your first visit.");
  assert.equal(seo.canonicalPath, "/blog/new-clinic-note/");
});

test("an empty excerpt falls back to the first paragraph", () => {
  assert.equal(
    firstParagraph("<h2>Skip</h2><p>Winter can feel heavier.</p><p>Second.</p>"),
    "Winter can feel heavier.",
  );
  const seo = resolveCmsBlogSeo(
    {
      slug: "new-clinic-note",
      title: "A Note From the Clinic",
      excerpt: "  ",
      bodyHtml: "<p>Winter can feel heavier.</p>",
    },
    [],
  );
  assert.equal(seo.description, "Winter can feel heavier.");
});

test("title dedupe ignores the same slug and a different title", () => {
  assert.equal(
    listedSlugForDuplicateTitle("A Note From the Clinic", "new-clinic-note", listed),
    null,
  );
  assert.equal(
    listedSlugForDuplicateTitle(
      "Can Hormone Therapy Help with Winter Fatigue and Weight Changes",
      "can-hormone-therapy-help-with-winter-fatigue-and-weight-changes",
      listed,
    ),
    null,
  );
});
