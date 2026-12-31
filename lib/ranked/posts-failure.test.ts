import assert from "node:assert/strict";
import test from "node:test";
import { getLiveRankedBlogPosts } from "./posts";

const originalFetch = globalThis.fetch;

test("Ranked list failure throws instead of returning an empty post list", async () => {
  const previousKey = process.env.RANKED_API_KEY;
  const previousProject = process.env.RANKED_PROJECT_ID;
  process.env.RANKED_API_KEY = "test-key";
  process.env.RANKED_PROJECT_ID = "project-1";

  globalThis.fetch = (async () =>
    new Response("nope", { status: 503, statusText: "Unavailable" })) as typeof fetch;

  await assert.rejects(() => getLiveRankedBlogPosts(), /Ranked API 503/);

  globalThis.fetch = originalFetch;
  if (previousKey === undefined) delete process.env.RANKED_API_KEY;
  else process.env.RANKED_API_KEY = previousKey;
  if (previousProject === undefined) delete process.env.RANKED_PROJECT_ID;
  else process.env.RANKED_PROJECT_ID = previousProject;
});
