import assert from "node:assert/strict";
import test from "node:test";
import { formatDevPushRefusal, DEV_PUSH_MARKER_DELETE_SQL, isDevPushBatch } from "./dev-push-marker";
import {
  shouldMigrateDuringProductionBuild,
  shouldPushSchema,
  shouldRunProdMigrations,
} from "./schema-mode";

test("production never pushes schema", () => {
  assert.equal(shouldPushSchema({ NODE_ENV: "production" }), false);
  assert.equal(
    shouldPushSchema({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" }),
    false,
  );
  assert.equal(shouldPushSchema({ NODE_ENV: "development", VERCEL: "1" }), false);
  assert.equal(shouldPushSchema({ NODE_ENV: "development", CMS_IMPORT_APPLY: "1" }), false);
  assert.equal(shouldPushSchema({ NODE_ENV: "development", PAYLOAD_PUSH: "false" }), false);
});

test("local development can still push", () => {
  assert.equal(shouldPushSchema({ NODE_ENV: "development" }), true);
  assert.equal(shouldRunProdMigrations({ NODE_ENV: "development" }), false);
});

test("prod migrations do not run during static generation", () => {
  assert.equal(
    shouldRunProdMigrations({
      VERCEL_ENV: "production",
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
    }),
    false,
  );
  assert.equal(
    shouldRunProdMigrations({
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      IS_NEXT_WORKER: "true",
    }),
    false,
  );
  assert.equal(
    shouldRunProdMigrations({
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      PAYLOAD_SKIP_PROD_MIGRATIONS: "1",
    }),
    false,
  );
});

test("production runtime can apply migrations and preview builds cannot", () => {
  assert.equal(
    shouldRunProdMigrations({ VERCEL_ENV: "production", NODE_ENV: "production" }),
    true,
  );
  assert.equal(shouldRunProdMigrations({ VERCEL_ENV: "preview", NODE_ENV: "production" }), false);
  assert.equal(shouldRunProdMigrations({ NODE_ENV: "production" }), false);
  assert.equal(
    shouldMigrateDuringProductionBuild({ NODE_ENV: "production", VERCEL_ENV: "production" }),
    true,
  );
  assert.equal(
    shouldMigrateDuringProductionBuild({ NODE_ENV: "production", VERCEL_ENV: "preview" }),
    false,
  );
  assert.equal(shouldMigrateDuringProductionBuild({ NODE_ENV: "production" }), false);
});

test("dev-push refusal names the one-row delete and does not answer the prompt", () => {
  assert.equal(isDevPushBatch(-1), true);
  assert.equal(isDevPushBatch("-1"), true);
  assert.equal(isDevPushBatch(1), false);
  const message = formatDevPushRefusal([{ id: 3, name: "dev", batch: -1 }]);
  assert.match(message, /DELETE FROM payload_migrations WHERE name='dev' AND batch=-1;/);
  assert.equal(message.includes(DEV_PUSH_MARKER_DELETE_SQL), true);
  assert.equal(message.includes("id=3 name=dev batch=-1"), true);
  assert.equal(/\n\s*y\s*\n/i.test(message), false);
  assert.match(message, /does not answer that prompt/);
  assert.match(message, /does not delete the marker/);
});
