import { describe, expect, test } from "bun:test";

import { toDataFiles } from "./shikiData.ts";

const CSS = {
  name: "css",
  displayName: "Style Sheets",
  scopeName: "source.css",
  patterns: [],
  repository: {},
};
const HTML = {
  name: "html",
  scopeName: "text.html.basic",
  patterns: [],
  repository: {},
  embeddedLangs: ["css"],
};
const MARKDOWN = {
  name: "markdown",
  scopeName: "text.html.markdown",
  patterns: [],
  repository: {},
  embeddedLangs: ["htm"],
  embeddedLangsLazy: ["css", "html", "missing"],
};
const DAY = { name: "day", type: "light" as const, colors: {}, tokenColors: [] };
const NIGHT = { name: "night", type: "dark" as const, colors: {}, tokenColors: [] };
const LINGUIST_LANGUAGES = [
  { name: "Style Sheets", tmScope: "source.styles", color: "#000001" },
  { name: "Htm", tmScope: "source.htm", color: "#000002" },
  { name: "Text", tmScope: "text.html.markdown", color: "#000003" },
];

describe("toDataFiles", () => {
  test("[positive] 埋め込み言語が複数の言語に含まれるとき言語定義を1件にまとめ、言語色を索引に出力する", () => {
    const languages = [
      { id: "html", aliases: ["htm"], registrations: [CSS, HTML] },
      { id: "css", aliases: [], registrations: [CSS] },
    ];
    const themes = [
      { id: "day", type: "light" as const, registration: DAY },
      { id: "night", type: "dark" as const, registration: NIGHT },
    ];

    const files = toDataFiles(languages, themes, LINGUIST_LANGUAGES);

    expect(files).toEqual([
      { fileName: "langs/css.json", source: JSON.stringify(CSS) },
      { fileName: "langs/html.json", source: JSON.stringify(HTML) },
      { fileName: "themes/day.json", source: JSON.stringify(DAY) },
      { fileName: "themes/night.json", source: JSON.stringify(NIGHT) },
      {
        fileName: "index.json",
        source: JSON.stringify({
          languages: { css: [], html: ["css"] },
          aliases: { htm: "html" },
          colors: { css: "#000001", html: "#000002" },
          themes: { day: "light", night: "dark" },
        }),
      },
    ]);
  });

  test("[positive] 埋め込み言語が別名と同梱していない言語名を含むとき同梱している言語のIDだけを索引に出力する", () => {
    const languages = [
      { id: "html", aliases: ["htm"], registrations: [CSS, HTML] },
      { id: "markdown", aliases: [], registrations: [MARKDOWN] },
    ];

    const files = toDataFiles(languages, [], LINGUIST_LANGUAGES);

    expect(files).toEqual([
      { fileName: "langs/css.json", source: JSON.stringify(CSS) },
      { fileName: "langs/html.json", source: JSON.stringify(HTML) },
      { fileName: "langs/markdown.json", source: JSON.stringify(MARKDOWN) },
      {
        fileName: "index.json",
        source: JSON.stringify({
          languages: { css: [], html: ["css"], markdown: ["html", "css"] },
          aliases: { htm: "html" },
          colors: { css: "#000001", html: "#000002", markdown: "#000003" },
          themes: {},
        }),
      },
    ]);
  });
});
