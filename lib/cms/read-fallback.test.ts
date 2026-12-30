import assert from "node:assert/strict";
import test from "node:test";
import {
  isNextProductionBuild,
  serveReadFallback,
  withReadFallback,
} from "./read-fallback";

test("production build detection follows NEXT_PHASE", () => {
  const previous = process.env.NEXT_PHASE;
  process.env.NEXT_PHASE = "phase-production-build";
  assert.equal(isNextProductionBuild(), true);
  process.env.NEXT_PHASE = "phase-production-server";
  assert.equal(isNextProductionBuild(), false);
  if (previous === undefined) delete process.env.NEXT_PHASE;
  else process.env.NEXT_PHASE = previous;
});

test("runtime fallback calls connection() before returning the designed value", async () => {
  const previous = process.env.NEXT_PHASE;
  delete process.env.NEXT_PHASE;
  let connected = 0;
  const value = await serveReadFallback("fallback", async () => {
    connected += 1;
  });
  assert.equal(value, "fallback");
  assert.equal(connected, 1);
  if (previous === undefined) delete process.env.NEXT_PHASE;
  else process.env.NEXT_PHASE = previous;
});

test("build fallback skips connection() so prerender can finish", async () => {
  const previous = process.env.NEXT_PHASE;
  process.env.NEXT_PHASE = "phase-production-build";
  let connected = 0;
  const value = await serveReadFallback("fallback", async () => {
    connected += 1;
  });
  assert.equal(value, "fallback");
  assert.equal(connected, 0);
  if (previous === undefined) delete process.env.NEXT_PHASE;
  else process.env.NEXT_PHASE = previous;
});

test("a failed cached-style read throws, and the caller fallback uses connection()", async () => {
  const previous = process.env.NEXT_PHASE;
  delete process.env.NEXT_PHASE;

  async function cachedRead(): Promise<string> {
    throw new Error("database unreachable");
  }

  await assert.rejects(() => cachedRead(), /database unreachable/);

  let connected = 0;
  const value = await withReadFallback(
    cachedRead,
    "designed-fallback",
    "test",
    async () => {
      connected += 1;
    },
  );
  assert.equal(value, "designed-fallback");
  assert.equal(connected, 1);

  if (previous === undefined) delete process.env.NEXT_PHASE;
  else process.env.NEXT_PHASE = previous;
});
