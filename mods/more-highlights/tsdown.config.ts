import { defineConfig } from "tsdown";

import packageJson from "./package.json" with { type: "json" };
import { moduleSize } from "./scripts/module-size.ts";
import { pluginManifest } from "./scripts/plugin-manifest.ts";
import { shikiData } from "./scripts/shiki-data.ts";

const OUT_DIR = "dist";

export default defineConfig({
  entry: { register: "src/register.tsx" },
  tsconfig: "src/tsconfig.json",
  outDir: OUT_DIR,
  format: "esm",
  platform: "neutral",
  dts: false,
  // Claude Codeが生成する型定義を残すため`.claude-plugin/types`を除外
  clean: [`${OUT_DIR}/!(.claude-plugin)`, `${OUT_DIR}/.claude-plugin/!(types)`],
  failOnWarn: true,
  plugins: [pluginManifest(packageJson), shikiData(), moduleSize()],
  outExtensions: () => ({ js: ".js" }),
});
