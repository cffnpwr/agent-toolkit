import { describe, expect, test } from "bun:test";

import { toManifestFiles } from "./pluginManifest.ts";

describe("toManifestFiles", () => {
  test("[positive] マニフェストに不要な項目を含むパッケージ情報と明暗のテーマを渡すと必要な項目と明暗ごとのテーマの選択肢を出力する", () => {
    const metadata = {
      name: "sample",
      version: "1.2.3",
      description: "Sample mods",
      author: { name: "someone" },
      license: "MIT",
      private: true,
      scripts: { build: "tsdown" },
    };
    const themes = [
      { id: "first-dark", type: "dark" },
      { id: "first-light", type: "light" },
      { id: "second-dark", type: "dark" },
    ] as const;

    const files = toManifestFiles(metadata, ["register.js"], themes);

    expect(files).toEqual([
      {
        fileName: ".claude-plugin/plugin.json",
        source: JSON.stringify({
          name: "sample",
          version: "1.2.3",
          description: "Sample mods",
          author: { name: "someone" },
          license: "MIT",
          userConfig: {
            darkTheme: {
              type: "string",
              title: "Dark theme",
              description: "Shiki theme used while Claude Code's theme is dark",
              default: "github-dark",
              options: ["first-dark", "second-dark"],
            },
            lightTheme: {
              type: "string",
              title: "Light theme",
              description: "Shiki theme used while Claude Code's theme is light",
              default: "github-light",
              options: ["first-light"],
            },
          },
        }),
      },
      {
        fileName: "hooks/hooks.json",
        source: "{\"modules\":[\"../register.js\"]}",
      },
    ]);
  });
});
