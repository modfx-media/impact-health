import assert from "node:assert/strict";
import test from "node:test";
import { migrateChildEnv, payloadMigrateArgs, redactSecrets } from "./migrate-production";
import { nextBuildEnv } from "./production-build";

test("payload migrate is only the migrate command", () => {
  assert.deepEqual([...payloadMigrateArgs], ["migrate"]);
  const joined = payloadMigrateArgs.join(" ");
  assert.doesNotMatch(joined, /force|accept|yes|\by\b/i);
});

test("migrate child cannot skip or force a push, and next build cannot migrate", () => {
  const child = migrateChildEnv({
    NODE_ENV: "development",
    VERCEL_ENV: "production",
    PAYLOAD_SKIP_PROD_MIGRATIONS: "1",
    PAYLOAD_FORCE_DRIZZLE_PUSH: "true",
    DATABASE_URL: "postgresql://user:secret@example.test/db",
  });
  assert.equal(child.NODE_ENV, "production");
  assert.equal(child.PAYLOAD_SKIP_PROD_MIGRATIONS, undefined);
  assert.equal(child.PAYLOAD_FORCE_DRIZZLE_PUSH, undefined);
  assert.equal("forceAcceptWarning" in child, false);

  const next = nextBuildEnv({ VERCEL_ENV: "production", NODE_ENV: "production" });
  assert.equal(next.PAYLOAD_SKIP_PROD_MIGRATIONS, "1");
});

test("logs redact database URLs", () => {
  const redacted = redactSecrets(
    "connect postgres://role:s3cret@ep-example.neon.tech/neondb?sslmode=require failed",
  );
  assert.equal(redacted.includes("s3cret"), false);
  assert.match(redacted, /postgresql:\/\/\[redacted\]/);
});
