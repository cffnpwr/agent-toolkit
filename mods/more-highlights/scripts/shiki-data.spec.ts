import { describe, expect, test } from "bun:test";

import { toDataFiles } from "./shiki-data.ts";

const CSS = { name: "css", scopeName: "source.css", patterns: [], repository: {} };
const HTML = {
  name: "html",
  scopeName: "text.html.basic",
  patterns: [],
  repository: {},
  embeddedLangs: ["css"],
};
const DAY = { name: "day", type: "light" as const, colors: {}, tokenColors: [] };
const NIGHT = { name: "night", type: "dark" as const, colors: {}, tokenColors: [] };

describe("toDataFiles", () => {
  test("[positive] 埋め込み言語が複数の言語に含まれるとき言語定義を1件にまとめて出力する", () => {
    const languages = [
      { id: "html", aliases: ["htm"], registrations: [CSS, HTML] },
      { id: "css", aliases: [], registrations: [CSS] },
    ];
    const themes = [
      { id: "day", type: "light" as const, registration: DAY },
      { id: "night", type: "dark" as const, registration: NIGHT },
    ];

    const files = toDataFiles(languages, themes);

    expect(files).toEqual([
      { fileName: "langs/css.json", source: JSON.stringify(CSS) },
      { fileName: "langs/html.json", source: JSON.stringify(HTML) },
      { fileName: "themes/day.json", source: JSON.stringify(DAY) },
      { fileName: "themes/night.json", source: JSON.stringify(NIGHT) },
      {
        fileName: "index.json",
        source: JSON.stringify({
          languages: ["css", "html"],
          aliases: { htm: "html" },
          themes: { day: "light", night: "dark" },
        }),
      },
    ]);
  });
});
