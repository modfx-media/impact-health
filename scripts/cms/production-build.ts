import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { migrateProductionDatabase, repoRoot } from "./migrate-production";

export function nextBuildEnv(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...base,
    PAYLOAD_SKIP_PROD_MIGRATIONS: "1",
  };
}

async function runNextBuild(): Promise<number> {
  const nextBin = path.join(repoRoot, "node_modules/next/dist/bin/next");
  const child = spawn(process.execPath, [nextBin, "build"], {
    cwd: repoRoot,
    env: nextBuildEnv(process.env),
    stdio: "inherit",
  });
  return await new Promise<number>((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function main(): Promise<void> {
  await migrateProductionDatabase();
  const code = await runNextBuild();
  process.exit(code);
}

const entryArg = process.argv[1];
const isEntry =
  typeof entryArg === "string" &&
  import.meta.url === pathToFileURL(path.resolve(entryArg)).href;

if (isEntry) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exit(1);
  });
}
