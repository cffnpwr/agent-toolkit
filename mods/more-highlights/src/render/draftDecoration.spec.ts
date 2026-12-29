import { describe, expect, mock, test } from "bun:test";

import type { StyledNode } from "./styledNode.ts";

import { createCodeHighlighter } from "../highlight/codeHighlighter.ts";
import { toMarkdownTheme } from "../theme/markdownTheme.ts";

import { decorateDraft, toDraftDecorations } from "./draftDecoration.ts";

const THEME = {
  id: "dark",
  registration: {
    name: "fixture theme",
    type: "dark" as const,
    colors: { "editor.foreground": "#aaaaaa", "editor.background": "#111111" },
    tokenColors: [
      { scope: "markup.inline.raw", settings: { foreground: "#000002" } },
      {
        scope: "markup.fenced_code.block",
        settings: { foreground: "#000003" },
      },
      {
        scope: "keyword",
        settings: { foreground: "#000005", fontStyle: "italic" },
      },
    ],
  },
};
const DATA_FILES: Record<string, string> = {
  "index.json": JSON.stringify({
    languages: { fixture: [] },
    aliases: {},
    colors: { fixture: "#000007" },
  }),
  "langs/fixture.json": JSON.stringify({
    name: "fixture",
    scopeName: "source.fixture",
    patterns: [{ match: "\\bkey\\b", name: "keyword.fixture" }],
  }),
};
const DRAFT = "`a`\n\n```fixture\nkey\n```";

const createHighlightLoader = () => {
  const readDataFile = mock((fileName: string) => {
    return Promise.resolve(DATA_FILES[fileName] ?? "");
  });
  const prepareHighlight = createCodeHighlighter();

  return {
    readDataFile,
    loadHighlight: (languageNames: readonly string[]) => {
      return prepareHighlight(readDataFile, THEME, languageNames);
    },
  };
};

describe("toDraftDecorations", () => {
  test("[positive] スタイルのあるノードが文字列の間にあるときノードの文字の範囲の装飾を返す", () => {
    const nodes: StyledNode[] = [
      "ab",
      {
        style: {
          color: "#000001",
          backgroundColor: "#000002",
          dimColor: true,
          italic: true,
          underline: true,
          strikethrough: true,
        },
        children: ["cde"],
      },
      "f",
    ];

    const result = toDraftDecorations(nodes);

    expect(result).toEqual([
      {
        start: 2,
        end: 5,
        color: "#000001",
        backgroundColor: "#000002",
        dimColor: true,
        italic: true,
        underline: true,
        strikethrough: true,
      },
    ]);
  });

  test("[positive] ノードの太さが太字のとき太字の装飾を返す", () => {
    const nodes: StyledNode[] = [
      { style: { weight: "bold" }, children: ["a"] },
    ];

    const result = toDraftDecorations(nodes);

    expect(result).toEqual([{ start: 0, end: 1, bold: true }]);
  });

  test("[positive] スタイルのあるノードが入れ子のとき親の装飾を子の装飾より前に返す", () => {
    const nodes: StyledNode[] = [
      "a",
      {
        style: { color: "#000001" },
        children: [
          "b",
          { style: { dimColor: true }, children: ["cd"] },
          { style: { italic: true }, children: ["e"] },
        ],
        codeLine: { isFirst: true, code: "bcde" },
      },
      { style: { color: "#000002" }, children: ["f"] },
    ];

    const result = toDraftDecorations(nodes);

    expect(result).toEqual([
      { start: 1, end: 5, color: "#000001" },
      { start: 2, end: 4, dimColor: true },
      { start: 4, end: 5, italic: true },
      { start: 5, end: 6, color: "#000002" },
    ]);
  });

  test("[positive] ノードが文字を持たないときそのノードの装飾を返さない", () => {
    const nodes: StyledNode[] = [
      { style: { color: "#000001" }, children: [] },
      { style: { color: "#000002" }, children: ["a"] },
    ];

    const result = toDraftDecorations(nodes);

    expect(result).toEqual([{ start: 0, end: 1, color: "#000002" }]);
  });
});

describe("decorateDraft", () => {
  test("[positive] 期限を過ぎないとき言語名のあるコードブロックを含む下書きの装飾をテーマの配色で返す", async () => {
    const { loadHighlight } = createHighlightLoader();

    const result = await decorateDraft(
      toMarkdownTheme(THEME.registration),
      loadHighlight,
      () => false,
      DRAFT,
    );

    expect(result).toEqual([
      { start: 0, end: 3, color: "#000002", backgroundColor: "#111111" },
      { start: 0, end: 1, dimColor: true },
      { start: 2, end: 3, dimColor: true },
      { start: 5, end: 15, color: "#000003", backgroundColor: "#111111" },
      { start: 5, end: 8, dimColor: true },
      { start: 8, end: 15, color: "#000007" },
      { start: 16, end: 19, color: "#000003", backgroundColor: "#111111" },
      { start: 16, end: 19, color: "#000005", italic: true },
      { start: 20, end: 23, color: "#000003", backgroundColor: "#111111" },
      { start: 20, end: 23, dimColor: true },
    ]);
  });

  test("[positive] 解析の途中で期限を過ぎたときデータファイルを読み込まずに空の配列を返す", async () => {
    const { readDataFile, loadHighlight } = createHighlightLoader();

    const result = await decorateDraft(
      toMarkdownTheme(THEME.registration),
      loadHighlight,
      () => true,
      DRAFT,
    );

    expect(result).toEqual([]);
    expect(readDataFile.mock.calls).toEqual([]);
  });

  test("[positive] 解析を終えた後に期限を過ぎたとき下書きの装飾を返す", async () => {
    const { loadHighlight } = createHighlightLoader();
    const isExpired = mock<() => boolean>()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(false)
      .mockReturnValue(true);

    const result = await decorateDraft(
      toMarkdownTheme(THEME.registration),
      loadHighlight,
      isExpired,
      "`a`",
    );

    expect(result).toEqual([
      { start: 0, end: 3, color: "#000002", backgroundColor: "#111111" },
      { start: 0, end: 1, dimColor: true },
      { start: 2, end: 3, dimColor: true },
    ]);
    expect(isExpired.mock.calls).toEqual([[], []]);
  });
});
