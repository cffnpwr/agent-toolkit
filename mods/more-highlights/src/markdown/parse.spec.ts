import { describe, expect, mock, test } from "bun:test";

import type { TokenType } from "micromark-util-types";

import type { MdNode } from "./parse.ts";

import {
  parseMarkdown,
  parseMarkdownWithin,
  toFenceLanguageNames,
} from "./parse.ts";

type ParseCase = {
  title: string;
  markdown: string;
  nodes: MdNode[];
};

type LanguageNameCase = {
  title: string;
  markdown: string;
  languageNames: string[];
};

const token = (type: TokenType, ...children: MdNode[]): MdNode => ({
  type,
  children,
});

const text = (raw: string): MdNode => ({ type: "Text", raw });

describe("parseMarkdown", () => {
  test.each<ParseCase>([
    {
      title: "本文が空文字列のときノードを返さない",
      markdown: "",
      nodes: [],
    },
    {
      title: "本文が太字を含むとき記号と文字を入れ子のノードとして返す",
      markdown: "a **b**",
      nodes: [
        token(
          "content",
          token(
            "paragraph",
            token("data", text("a ")),
            token(
              "strong",
              token("strongSequence", text("**")),
              token("strongText", token("data", text("b"))),
              token("strongSequence", text("**")),
            ),
          ),
        ),
      ],
    },
    {
      title: "本文がBOMで始まるときBOMを先頭のTextノードとして返す",
      markdown: "\uFEFF*a*",
      nodes: [
        text("\uFEFF"),
        token(
          "content",
          token(
            "paragraph",
            token(
              "emphasis",
              token("emphasisSequence", text("*")),
              token("emphasisText", token("data", text("a"))),
              token("emphasisSequence", text("*")),
            ),
          ),
        ),
      ],
    },
    {
      title: "本文の途中にBOMがあるとき前後の文字と同じTextノードに含める",
      markdown: "a\uFEFF",
      nodes: [
        token("content", token("paragraph", token("data", text("a\uFEFF")))),
      ],
    },
    {
      title: "引用の中に空行があるとき行末のノードに次の行の記号を含めない",
      markdown: "> a\n>\n> b",
      nodes: [
        token(
          "blockQuote",
          token(
            "blockQuotePrefix",
            token("blockQuoteMarker", text(">")),
            token("blockQuotePrefixWhitespace", text(" ")),
          ),
          token("content", token("paragraph", token("data", text("a")))),
          token("lineEnding", text("\n")),
          token("blockQuotePrefix", token("blockQuoteMarker", text(">"))),
          token("lineEndingBlank", text("\n")),
          token(
            "blockQuotePrefix",
            token("blockQuoteMarker", text(">")),
            token("blockQuotePrefixWhitespace", text(" ")),
          ),
          token("content", token("paragraph", token("data", text("b")))),
        ),
      ],
    },
    {
      title: "引用の中の行末がCRLFのとき行末のノードにCRLFだけを含める",
      markdown: "> a\r\n>\r\n> b",
      nodes: [
        token(
          "blockQuote",
          token(
            "blockQuotePrefix",
            token("blockQuoteMarker", text(">")),
            token("blockQuotePrefixWhitespace", text(" ")),
          ),
          token("content", token("paragraph", token("data", text("a")))),
          token("lineEnding", text("\r\n")),
          token("blockQuotePrefix", token("blockQuoteMarker", text(">"))),
          token("lineEndingBlank", text("\r\n")),
          token(
            "blockQuotePrefix",
            token("blockQuoteMarker", text(">")),
            token("blockQuotePrefixWhitespace", text(" ")),
          ),
          token("content", token("paragraph", token("data", text("b")))),
        ),
      ],
    },
    {
      title: "リスト項目の中の字下げコードの後に空行があるとき空行のノードに次の行の字下げを含めない",
      markdown: "-     c\n\n  b",
      nodes: [
        token(
          "listUnordered",
          token(
            "listItemPrefix",
            token("listItemMarker", text("-")),
            token("listItemPrefixWhitespace", text(" ")),
          ),
          token(
            "codeIndented",
            token("linePrefix", text("    ")),
            token("codeFlowValue", text("c")),
          ),
          token("lineEnding", text("\n")),
          token("lineEndingBlank", text("\n")),
          token("listItemIndent", text("  ")),
          token("content", token("paragraph", token("data", text("b")))),
        ),
      ],
    },
    {
      title: "本文がチルダ1つの取り消し線を含むとき取り消し線のノードを返す",
      markdown: "~a~",
      nodes: [
        token(
          "content",
          token(
            "paragraph",
            token(
              "strikethrough",
              token("strikethroughSequence", text("~")),
              token("strikethroughText", token("data", text("a"))),
              token("strikethroughSequence", text("~")),
            ),
          ),
        ),
      ],
    },
    {
      title: "本文がwwwで始まるURLを含むとき自動リンクのノードを返す",
      markdown: "www.a.b",
      nodes: [
        token(
          "content",
          token(
            "paragraph",
            token(
              "literalAutolink",
              token("literalAutolinkWww", text("www.a.b")),
            ),
          ),
        ),
      ],
    },
    {
      title: "リスト項目がチェックボックスで始まるときタスクリストのノードを返す",
      markdown: "- [ ] a",
      nodes: [
        token(
          "listUnordered",
          token(
            "listItemPrefix",
            token("listItemMarker", text("-")),
            token("listItemPrefixWhitespace", text(" ")),
          ),
          token(
            "content",
            token(
              "paragraph",
              token(
                "taskListCheck",
                token("taskListCheckMarker", text("[")),
                token("taskListCheckValueUnchecked", text(" ")),
                token("taskListCheckMarker", text("]")),
              ),
              token("data", text(" a")),
            ),
          ),
        ),
      ],
    },
    {
      title: "定義がある脚注の参照のとき脚注の参照と定義のノードを返す",
      markdown: "[^a]\n\n[^a]: b",
      nodes: [
        token(
          "content",
          token(
            "paragraph",
            token(
              "gfmFootnoteCall",
              token("gfmFootnoteCallLabelMarker", text("[")),
              token("gfmFootnoteCallMarker", text("^")),
              token("gfmFootnoteCallString", token("data", text("a"))),
              token("gfmFootnoteCallLabelMarker", text("]")),
            ),
          ),
        ),
        token("lineEnding", text("\n")),
        token("lineEndingBlank", text("\n")),
        token(
          "gfmFootnoteDefinition",
          token(
            "gfmFootnoteDefinitionLabel",
            token("gfmFootnoteDefinitionLabelMarker", text("[")),
            token("gfmFootnoteDefinitionMarker", text("^")),
            token(
              "gfmFootnoteDefinitionLabelString",
              token("data", text("a")),
            ),
            token("gfmFootnoteDefinitionLabelMarker", text("]")),
          ),
          token("definitionMarker", text(":")),
          token("gfmFootnoteDefinitionWhitespace", text(" ")),
          token("content", token("paragraph", token("data", text("b")))),
        ),
      ],
    },
    {
      title: "定義が無い脚注の参照のとき脚注の参照のノードを返さない",
      markdown: "[^a]",
      nodes: [
        token(
          "content",
          token(
            "paragraph",
            token("data", text("[")),
            token("data", text("^a]")),
          ),
        ),
      ],
    },
    {
      title: "本文がテーブルのときテーブルのノードを返す",
      markdown: "|a|\n|-|",
      nodes: [
        token(
          "table",
          token(
            "tableHead",
            token(
              "tableRow",
              token(
                "tableHeader",
                token("tableCellDivider", text("|")),
                token("tableContent", token("data", text("a"))),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            token(
              "tableDelimiterRow",
              token(
                "tableDelimiter",
                token("tableCellDivider", text("|")),
                token(
                  "tableContent",
                  token("tableDelimiterFiller", text("-")),
                ),
                token("tableCellDivider", text("|")),
              ),
            ),
          ),
        ),
      ],
    },
  ])("[positive] $title", ({ markdown, nodes }) => {
    expect(parseMarkdown(markdown)).toEqual(nodes);
  });
});

describe("parseMarkdownWithin", () => {
  test("[positive] 期限を過ぎないとき分割の境界をまたぐ文字と記法を含む本文をトークンの木にする", () => {
    const isExpired = mock(() => false);
    const leadingText = `${"a".repeat(999)}😀 `;

    const result = parseMarkdownWithin(`${leadingText}**b**`, isExpired);

    expect(result).toEqual([
      token(
        "content",
        token(
          "paragraph",
          token("data", text(leadingText)),
          token(
            "strong",
            token("strongSequence", text("**")),
            token("strongText", token("data", text("b"))),
            token("strongSequence", text("**")),
          ),
        ),
      ),
    ]);
    expect(isExpired.mock.calls).toEqual([[], [], []]);
  });

  test("[positive] 最初の分割を渡す前に期限を過ぎているとき解析せずにundefinedを返す", () => {
    const isExpired = mock(() => true);

    const result = parseMarkdownWithin("a".repeat(2001), isExpired);

    expect(result).toBeUndefined();
    expect(isExpired.mock.calls).toEqual([[]]);
  });

  test("[positive] 2番目の分割を渡す前に期限を過ぎたとき残りを解析せずにundefinedを返す", () => {
    const isExpired = mock<() => boolean>()
      .mockReturnValueOnce(false)
      .mockReturnValue(true);

    const result = parseMarkdownWithin("a".repeat(2001), isExpired);

    expect(result).toBeUndefined();
    expect(isExpired.mock.calls).toEqual([[], []]);
  });

  test("[positive] 最後の分割を渡した後に期限を過ぎたとき後処理をせずにundefinedを返す", () => {
    const isExpired = mock(() => true);

    const result = parseMarkdownWithin("a", isExpired);

    expect(result).toBeUndefined();
    expect(isExpired.mock.calls).toEqual([[]]);
  });

  test("[positive] 後処理の後に期限を過ぎたときundefinedを返す", () => {
    const isExpired = mock<() => boolean>()
      .mockReturnValueOnce(false)
      .mockReturnValue(true);

    const result = parseMarkdownWithin("a", isExpired);

    expect(result).toBeUndefined();
    expect(isExpired.mock.calls).toEqual([[], []]);
  });
});

describe("toFenceLanguageNames", () => {
  test.each<LanguageNameCase>([
    {
      title: "本文が言語名のあるフェンスのコードブロックのときその言語名を返す",
      markdown: "```js\na\n```",
      languageNames: ["js"],
    },
    {
      title: "フェンスの言語名の後に付加情報があるとき言語名だけを返す",
      markdown: "```js title\na\n```",
      languageNames: ["js"],
    },
    {
      title: "本文が引用とリストの中のフェンスのコードブロックを含むとき出現順にすべての言語名を返す",
      markdown: "```js\na\n```\n\n> ~~~Py\n> b\n> ~~~\n\n- ```js\n  c\n  ```",
      languageNames: ["js", "Py", "js"],
    },
    {
      title: "本文が言語名のないフェンスのコードブロックのとき空の配列を返す",
      markdown: "```\na\n```",
      languageNames: [],
    },
    {
      title: "本文がインデントコードブロックとインラインコードのとき空の配列を返す",
      markdown: "`js`\n\n    js",
      languageNames: [],
    },
  ])("[positive] $title", ({ markdown, languageNames }) => {
    const nodes = parseMarkdown(markdown);

    const result = toFenceLanguageNames(nodes);

    expect(result).toEqual(languageNames);
  });
});
