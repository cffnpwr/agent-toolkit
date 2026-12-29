import { defineConfig } from "tsdown";

import packageJson from "./package.json" with { type: "json" };
import { moduleSize } from "./scripts/moduleSize.ts";
import { pluginManifest } from "./scripts/pluginManifest.ts";
import { shikiData } from "./scripts/shikiData.ts";

const OUT_DIR = "dist";
const TERMINAL_SCRIPT = "src/theme/terminalColorScheme.sh";

export default defineConfig({
  entry: { register: "src/register.tsx" },
  tsconfig: "src/tsconfig.json",
  outDir: OUT_DIR,
  format: "esm",
  platform: "neutral",
  dts: false,
  deps: { onlyBundle: false },
  // Claude Codeが生成する型定義を残すため`.claude-plugin/types`を除外
  clean: [`${OUT_DIR}/!(.claude-plugin)`, `${OUT_DIR}/.claude-plugin/!(types)`],
  failOnWarn: true,
  plugins: [pluginManifest(packageJson), shikiData(), moduleSize()],
  copy: [TERMINAL_SCRIPT],
  outExtensions: () => ({ js: ".js" }),
});
