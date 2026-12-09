import assert from "node:assert/strict";
import test from "node:test";
import {
  isDatabaseTimeout,
  isLivePost,
  livePostWhere,
  postRevalidatePaths,
  publicPostQuery,
} from "./live-post";

const WINTER = "2026-12-07T12:00:00.000Z";

test("a published post dated Dec 7 2026 noon UTC is live on Dec 8", () => {
  assert.equal(
    isLivePost(
      { _status: "published", publishDate: WINTER },
      new Date("2026-12-08T00:25:00.000Z"),
    ),
    true,
  );
});

test("the same post is not live before its publish instant", () => {
  assert.equal(
    isLivePost(
      { _status: "published", publishDate: WINTER },
      new Date("2026-12-07T11:59:00.000Z"),
    ),
    false,
  );
  assert.equal(
    isLivePost(
      { _status: "published", publishDate: WINTER },
      new Date("2026-12-07T12:00:00.000Z"),
    ),
    true,
  );
});

test("published posts with no date are live and future or unpublished posts are not", () => {
  const now = new Date("2026-12-08T00:00:00.000Z");
  assert.equal(isLivePost({ _status: "published", publishDate: null }, now), true);
  assert.equal(isLivePost({ _status: "published" }, now), true);
  assert.equal(
    isLivePost(
      { _status: "published", publishDate: "2026-12-09T00:00:00.000Z" },
      now,
    ),
    false,
  );
  assert.equal(
    isLivePost({ _status: "draft", publishDate: "2026-01-01T00:00:00.000Z" }, now),
    false,
  );
  assert.equal(
    isLivePost({ _status: "published", publishDate: "not-a-date" }, now),
    false,
  );
});

test("public queries constrain status and date unless draft mode is on", () => {
  const now = new Date("2026-12-08T00:00:00.000Z");
  const live = publicPostQuery({
    where: { slug: { equals: "winter-fatigue-weight-changes-hormone-therapy" } },
    now,
  });
  assert.equal(live.draft, false);
  assert.equal(live.overrideAccess, false);
  assert.deepEqual(live.where, {
    and: [
      { slug: { equals: "winter-fatigue-weight-changes-hormone-therapy" } },
      livePostWhere(now),
    ],
  });

  const draft = publicPostQuery({
    draft: true,
    where: { slug: { equals: "scheduled" } },
  });
  assert.equal(draft.draft, true);
  assert.equal(draft.overrideAccess, true);
  assert.deepEqual(draft.where, { slug: { equals: "scheduled" } });
});

test("post hooks revalidate the listing, the post path, and the sitemap", () => {
  assert.deepEqual(
    postRevalidatePaths(
      {
        slug: "winter-fatigue-weight-changes-hormone-therapy",
        path: "/blog/winter-fatigue-weight-changes-hormone-therapy",
      },
      { slug: "old-slug", path: "/blog/old-slug/" },
    ).sort(),
    [
      "/blog",
      "/blog/old-slug",
      "/blog/winter-fatigue-weight-changes-hormone-therapy",
      "/sitemap",
      "/sitemap.xml",
    ],
  );
});

test("database timeouts are distinguished from query bugs", () => {
  assert.equal(isDatabaseTimeout(new Error("connect ETIMEDOUT 10.0.0.1:5432")), true);
  assert.equal(
    isDatabaseTimeout(new Error("canceling statement due to statement timeout")),
    true,
  );
  assert.equal(isDatabaseTimeout(new Error('column "publish_date" does not exist')), false);
});
