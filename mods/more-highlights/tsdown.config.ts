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
  // Claude Codeが`.claude-plugin/types/`に生成する型定義を残すため除外
  clean: [`${OUT_DIR}/**`, `!${OUT_DIR}/.claude-plugin`],
  failOnWarn: true,
  plugins: [pluginManifest(packageJson), shikiData(), moduleSize()],
  outExtensions: () => ({ js: ".js" }),
});
