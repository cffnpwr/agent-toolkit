import { describe, expect, mock, test } from "bun:test";

import { createCodeHighlighter } from "./codeHighlighter.ts";

const INDEX = JSON.stringify({
  languages: { fixture: [], outer: ["fixture"], recursive: [] },
  aliases: { fx: "fixture" },
  colors: { fixture: "#000007" },
});
const FIXTURE_GRAMMAR = JSON.stringify({
  name: "fixture",
  scopeName: "source.fixture",
  patterns: [{ match: "\\bkey\\b", name: "keyword.fixture" }],
});
const OUTER_GRAMMAR = JSON.stringify({
  name: "outer",
  scopeName: "source.outer",
  embeddedLangs: ["fixture"],
  patterns: [
    { begin: "<", end: ">", patterns: [{ include: "source.fixture" }] },
  ],
});
const RECURSIVE_GRAMMAR = JSON.stringify({
  name: "recursive",
  scopeName: "source.recursive",
  patterns: [
    // JavaScriptの正規表現エンジンが対応していない、入れ子の再帰を含む正規表現
    { match: "(?<a>(?<b>x\\g<b>?)\\g<a>?)", name: "invalid.recursive" },
    { match: "\\bkey\\b", name: "keyword.recursive" },
  ],
});
const DATA_FILES: Record<string, string> = {
  "index.json": INDEX,
  "langs/fixture.json": FIXTURE_GRAMMAR,
  "langs/outer.json": OUTER_GRAMMAR,
  "langs/recursive.json": RECURSIVE_GRAMMAR,
};
const DARK_THEME = {
  id: "dark",
  registration: {
    name: "fixture theme",
    type: "dark" as const,
    colors: { "editor.foreground": "#222222", "editor.background": "#111111" },
    tokenColors: [
      {
        scope: "keyword",
        settings: { foreground: "#000005", fontStyle: "italic" },
      },
    ],
  },
};
const LIGHT_THEME = {
  id: "light",
  registration: {
    name: "fixture theme",
    type: "light" as const,
    colors: { "editor.foreground": "#333333", "editor.background": "#999999" },
    tokenColors: [{ scope: "keyword", settings: { foreground: "#000006" } }],
  },
};

const readFixture = (fileName: string): Promise<string> => {
  const file = DATA_FILES[fileName];

  return file === undefined
    ? Promise.reject(new Error(`no data file: ${fileName}`))
    : Promise.resolve(file);
};

describe("createCodeHighlighter", () => {
  test("[positive] 言語名が言語のIDのときテーマの配色と書体のトークンを行ごとに返す", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["fixture"],
    );
    const result = highlightCode("fixture", "key a\n\nb key");

    expect(result).toEqual([
      [
        { content: "key", style: { color: "#000005", italic: true } },
        { content: " a", style: { color: "#222222" } },
      ],
      [],
      [
        { content: "b ", style: { color: "#222222" } },
        { content: "key", style: { color: "#000005", italic: true } },
      ],
    ]);
    expect(readDataFile.mock.calls).toEqual([
      ["index.json"],
      ["langs/fixture.json"],
    ]);
  });

  test("[positive] 言語名が大文字を含む別名のとき別名が指す言語でハイライトする", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["FX"],
    );
    const result = highlightCode("FX", "key");

    expect(result).toEqual([
      [{ content: "key", style: { color: "#000005", italic: true } }],
    ]);
    expect(readDataFile.mock.calls).toEqual([
      ["index.json"],
      ["langs/fixture.json"],
    ]);
  });

  test("[positive] 言語が埋め込み言語を持つとき埋め込み言語の文法も読み込んでハイライトする", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["outer"],
    );
    const result = highlightCode("outer", "key <key>");

    expect(result).toEqual([
      [
        { content: "key <", style: { color: "#222222" } },
        { content: "key", style: { color: "#000005", italic: true } },
        { content: ">", style: { color: "#222222" } },
      ],
    ]);
    expect(readDataFile.mock.calls).toEqual([
      ["index.json"],
      ["langs/outer.json"],
      ["langs/fixture.json"],
    ]);
  });

  test("[positive] 文法が対応していない正規表現を含むとき他の規則でハイライトする", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["recursive"],
    );
    const result = highlightCode("recursive", "x key");

    expect(result).toEqual([
      [
        { content: "x ", style: { color: "#222222" } },
        { content: "key", style: { color: "#000005", italic: true } },
      ],
    ]);
  });

  test("[positive] 同じ言語を2回準備すると索引と文法を1回だけ読み込む", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();
    await prepareHighlight(readDataFile, DARK_THEME, ["fixture"]);

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["fixture", "outer"],
    );
    const result = highlightCode("fixture", "key");

    expect(result).toEqual([
      [{ content: "key", style: { color: "#000005", italic: true } }],
    ]);
    expect(readDataFile.mock.calls).toEqual([
      ["index.json"],
      ["langs/fixture.json"],
      ["langs/outer.json"],
    ]);
  });

  test("[positive] 同じコードを別の言語でハイライトすると言語ごとのトークンを返す", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["fixture", "outer"],
    );
    const fixtureTokenLines = highlightCode("fixture", "key");
    const outerTokenLines = highlightCode("outer", "key");

    expect(fixtureTokenLines).toEqual([
      [{ content: "key", style: { color: "#000005", italic: true } }],
    ]);
    expect(outerTokenLines).toEqual([
      [{ content: "key", style: { color: "#222222" } }],
    ]);
  });

  test("[positive] 別のテーマで準備するとそれぞれのテーマの配色のトークンを返す", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode: highlightDarkCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["fixture"],
    );
    const { highlightCode: highlightLightCode } = await prepareHighlight(
      readDataFile,
      LIGHT_THEME,
      ["fixture"],
    );
    const darkTokenLines = highlightDarkCode("fixture", "key a");
    const lightTokenLines = highlightLightCode("fixture", "key a");

    expect(darkTokenLines).toEqual([
      [
        { content: "key", style: { color: "#000005", italic: true } },
        { content: " a", style: { color: "#222222" } },
      ],
    ]);
    expect(lightTokenLines).toEqual([
      [
        { content: "key", style: { color: "#000006" } },
        { content: " a", style: { color: "#333333" } },
      ],
    ]);
  });

  test("[positive] 言語名が色のある言語の別名と色のない言語のIDのとき色のある言語の言語色だけを返す", async () => {
    const prepareHighlight = createCodeHighlighter();

    const { toLanguageColor } = await prepareHighlight(
      readFixture,
      DARK_THEME,
      ["FX", "outer"],
    );
    const fixtureColor = toLanguageColor("FX");
    const outerColor = toLanguageColor("outer");

    expect(fixtureColor).toBe("#000007");
    expect(outerColor).toBeUndefined();
  });

  test("[positive] 言語名が索引にないとき文法を読み込まずundefinedを返す", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      ["unknown"],
    );
    const result = highlightCode("unknown", "key");

    expect(result).toBeUndefined();
    expect(readDataFile.mock.calls).toEqual([["index.json"]]);
  });

  test("[positive] 言語名がないとき索引を読み込まない", async () => {
    const readDataFile = mock(readFixture);
    const prepareHighlight = createCodeHighlighter();

    const { highlightCode } = await prepareHighlight(
      readDataFile,
      DARK_THEME,
      [],
    );
    const result = highlightCode("fixture", "key");

    expect(result).toBeUndefined();
    expect(readDataFile.mock.calls).toEqual([]);
  });
});
