import { describe, expect, test } from "bun:test";

import { toManifestFiles } from "./plugin-manifest.ts";

describe("toManifestFiles", () => {
  test("[positive] マニフェストに不要な項目を含むパッケージ情報を渡すと必要な項目だけを出力する", () => {
    const metadata = {
      name: "sample",
      version: "1.2.3",
      description: "Sample mods",
      author: { name: "someone" },
      license: "MIT",
      private: true,
      scripts: { build: "tsdown" },
    };

    const files = toManifestFiles(metadata, ["register.js"]);

    expect(files).toEqual([
      {
        fileName: ".claude-plugin/plugin.json",
        source: "{\"name\":\"sample\",\"version\":\"1.2.3\",\"description\":\"Sample mods\",\"author\":{\"name\":\"someone\"},\"license\":\"MIT\"}",
      },
      {
        fileName: "hooks/hooks.json",
        source: "{\"modules\":[\"../register.js\"]}",
      },
    ]);
  });
});
