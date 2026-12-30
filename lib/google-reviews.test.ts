import assert from "node:assert/strict";
import test from "node:test";
import { fetchLiveGoogleReviews, fetchNewestReviews } from "./google-reviews";

const originalFetch = globalThis.fetch;

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

test("live Places read throws when credentials are missing", async () => {
  const previousKey = process.env.GOOGLE_PLACES_API_KEY;
  const previousAlt = process.env.GOOGLE_API_KEY;
  delete process.env.GOOGLE_PLACES_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  await assert.rejects(
    () => fetchLiveGoogleReviews(),
    /credentials are not configured/,
  );
  restoreEnv("GOOGLE_PLACES_API_KEY", previousKey);
  restoreEnv("GOOGLE_API_KEY", previousAlt);
});

test("live Places read throws on a non-OK response instead of returning fallback counts", async () => {
  const previousKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test-key";
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: { message: "quota" } }), {
      status: 503,
      statusText: "Unavailable",
    })) as typeof fetch;

  await assert.rejects(() => fetchLiveGoogleReviews(), /quota|Unavailable/);

  globalThis.fetch = originalFetch;
  restoreEnv("GOOGLE_PLACES_API_KEY", previousKey);
});

test("newest reviews fetch throws on API failure instead of returning []", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ status: "REQUEST_DENIED", error_message: "denied" }), {
      status: 200,
    })) as typeof fetch;

  await assert.rejects(
    () => fetchNewestReviews("test-key", "place-id"),
    /denied|REQUEST_DENIED/,
  );

  globalThis.fetch = originalFetch;
});

test("live Places read throws when the review count field is missing", async () => {
  const previousKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test-key";
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("reviews_sort=newest")) {
      return new Response(JSON.stringify({ status: "OK", result: { reviews: [] } }), {
        status: 200,
      });
    }
    return new Response(JSON.stringify({ rating: 4.9, reviews: [] }), { status: 200 });
  }) as typeof fetch;

  await assert.rejects(
    () => fetchLiveGoogleReviews(),
    /did not include a review count/,
  );

  globalThis.fetch = originalFetch;
  restoreEnv("GOOGLE_PLACES_API_KEY", previousKey);
});
