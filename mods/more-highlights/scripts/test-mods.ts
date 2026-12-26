import { $ } from "bun";
import { cp, rm } from "node:fs/promises";
import path from "node:path";

const PROJECT_ROOT = path.join(import.meta.dir, "..");
const DISTRIBUTION_DIRECTORY = path.join(PROJECT_ROOT, "dist");
const SOURCE_DIRECTORY = path.join(PROJECT_ROOT, "src");
const STAGING_DIRECTORY = path.join(
  PROJECT_ROOT,
  "node_modules/.cache/mods-test",
);

// `claude plugin test`はmodsのフォルダー内のテストだけを実行するため`dist`と`src`を複製
await rm(STAGING_DIRECTORY, { recursive: true, force: true });
await cp(DISTRIBUTION_DIRECTORY, STAGING_DIRECTORY, { recursive: true });
await cp(SOURCE_DIRECTORY, path.join(STAGING_DIRECTORY, "src"), {
  recursive: true,
});

const { exitCode } = await $`claude plugin test ${STAGING_DIRECTORY}`.nothrow();

process.exitCode = exitCode;
