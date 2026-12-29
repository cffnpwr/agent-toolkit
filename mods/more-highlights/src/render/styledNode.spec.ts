import { describe, expect, mock, test } from "bun:test";

import type {
  Highlight,
  HighlightCode,
} from "../highlight/codeHighlighter.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { StyledNode } from "./styledNode.ts";

import { parseMarkdown } from "../markdown/parse.ts";

import { toStyledNodes } from "./styledNode.ts";

type StyleCase = {
  title: string;
  markdown: string;
  styledNodes: StyledNode[];
};

const theme: MarkdownTheme = {
  foreground: "foreground",
  background: "background",
  styles: {
    heading1: { color: "heading1" },
    heading2: { color: "heading2" },
    heading3: { color: "heading3" },
    heading4: { color: "heading4" },
    heading5: { color: "heading5" },
    heading6: { color: "heading6" },
    strong: { color: "strong" },
    emphasis: { color: "emphasis" },
    strikethrough: { color: "strikethrough" },
    inlineCode: { color: "inlineCode" },
    escape: { color: "escape" },
    linkText: { color: "linkText" },
    linkUrl: { color: "linkUrl" },
    linkTitle: { color: "linkTitle" },
    imageText: { color: "imageText" },
    imageUrl: { color: "imageUrl" },
    referenceLabel: { color: "referenceLabel" },
    definitionUrl: { color: "definitionUrl" },
    autolink: { color: "autolink" },
    quote: { color: "quote" },
    list: { color: "list" },
    listMarker: { color: "listMarker" },
    thematicBreak: { color: "thematicBreak" },
    paragraph: { color: "paragraph" },
    fenceInfo: { color: "fenceInfo" },
    fencedCode: { color: "fencedCode" },
    indentedCode: { color: "indentedCode" },
  },
};

const NO_HIGHLIGHT: Highlight = {
  highlightCode: () => undefined,
  toLanguageColor: () => undefined,
};

describe("toStyledNodes", () => {
  test.each<StyleCase>([
    {
      title: "本文がレベル1のATX見出しのとき見出し1のスタイルを付ける",
      markdown: "# a",
      styledNodes: [
        {
          style: { color: "heading1" },
          children: ["#", " ", "a"],
        },
      ],
    },
    {
      title: "本文がレベル2のATX見出しのとき見出し2のスタイルを付ける",
      markdown: "## a",
      styledNodes: [
        {
          style: { color: "heading2" },
          children: ["##", " ", "a"],
        },
      ],
    },
    {
      title: "本文がレベル3のATX見出しのとき見出し3のスタイルを付ける",
      markdown: "### a",
      styledNodes: [
        {
          style: { color: "heading3" },
          children: ["###", " ", "a"],
        },
      ],
    },
    {
      title: "本文がレベル4のATX見出しのとき見出し4のスタイルを付ける",
      markdown: "#### a",
      styledNodes: [
        {
          style: { color: "heading4" },
          children: ["####", " ", "a"],
        },
      ],
    },
    {
      title: "本文がレベル5のATX見出しのとき見出し5のスタイルを付ける",
      markdown: "##### a",
      styledNodes: [
        {
          style: { color: "heading5" },
          children: ["#####", " ", "a"],
        },
      ],
    },
    {
      title: "本文がレベル6のATX見出しのとき見出し6のスタイルを付ける",
      markdown: "###### a",
      styledNodes: [
        {
          style: { color: "heading6" },
          children: ["######", " ", "a"],
        },
      ],
    },
    {
      title: "本文が下線に`=`を使い後ろに空白があるsetext見出しのとき見出し1のスタイルを付ける",
      markdown: "a\n===  ",
      styledNodes: [
        {
          style: { color: "heading1" },
          children: ["a", "\n", "===", "  "],
        },
      ],
    },
    {
      title: "本文が下線に`-`を使うsetext見出しのとき見出し2のスタイルを付ける",
      markdown: "a\n---",
      styledNodes: [
        {
          style: { color: "heading2" },
          children: ["a", "\n", "---"],
        },
      ],
    },
    {
      title: "本文が太字のとき太字のスタイルと太字の書体を付け記号を薄い色にする",
      markdown: "**a**",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { color: "strong", weight: "bold" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["**"],
                },
                "a",
                {
                  style: { dimColor: true },
                  children: ["**"],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: "本文が斜体のとき斜体のスタイルと斜体の書体を付け記号を薄い色にする",
      markdown: "*a*",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { color: "emphasis", italic: true },
              children: [
                {
                  style: { dimColor: true },
                  children: ["*"],
                },
                "a",
                {
                  style: { dimColor: true },
                  children: ["*"],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: "本文が取り消し線のとき取り消し線のスタイルと書体を付け記号を薄い色にする",
      markdown: "~a~",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { color: "strikethrough", strikethrough: true },
              children: [
                {
                  style: { dimColor: true },
                  children: ["~"],
                },
                "a",
                {
                  style: { dimColor: true },
                  children: ["~"],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: "本文がインラインコードのとき記号を含めてインラインコードの色と背景色を付ける",
      markdown: "`a`",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { color: "inlineCode", backgroundColor: "background" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["`"],
                },
                "a",
                {
                  style: { dimColor: true },
                  children: ["`"],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: "本文がエスケープと文字参照のときどちらにもエスケープのスタイルを付ける",
      markdown: "\\* &amp;",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { color: "escape" },
              children: ["\\", "*"],
            },
            " ",
            {
              style: { color: "escape" },
              children: ["&", "amp", ";"],
            },
          ],
        },
      ],
    },
    {
      title: "本文がタイトル付きのリンクのとき文字とURLとタイトルにリンクのスタイルを付ける",
      markdown: "[a](b \"c\")",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { dimColor: true },
              children: ["["],
            },
            {
              style: { color: "linkText" },
              children: ["a"],
            },
            {
              style: { dimColor: true },
              children: ["]"],
            },
            {
              style: { dimColor: true },
              children: ["("],
            },
            {
              style: { color: "linkUrl" },
              children: ["b"],
            },
            " ",
            {
              style: { dimColor: true },
              children: ["\""],
            },
            {
              style: { color: "linkTitle" },
              children: ["c"],
            },
            {
              style: { dimColor: true },
              children: ["\""],
            },
            {
              style: { dimColor: true },
              children: [")"],
            },
          ],
        },
      ],
    },
    {
      title: "本文がタイトル付きの画像のとき文字とURLに画像のスタイルを付けタイトルにリンクのスタイルを付ける",
      markdown: "![a](b \"c\")",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { dimColor: true },
              children: ["!"],
            },
            {
              style: { dimColor: true },
              children: ["["],
            },
            {
              style: { color: "imageText" },
              children: ["a"],
            },
            {
              style: { dimColor: true },
              children: ["]"],
            },
            {
              style: { dimColor: true },
              children: ["("],
            },
            {
              style: { color: "imageUrl" },
              children: ["b"],
            },
            " ",
            {
              style: { dimColor: true },
              children: ["\""],
            },
            {
              style: { color: "linkTitle" },
              children: ["c"],
            },
            {
              style: { dimColor: true },
              children: ["\""],
            },
            {
              style: { dimColor: true },
              children: [")"],
            },
          ],
        },
      ],
    },
    {
      title: "本文が参照リンクと参照定義のときラベルとURLとタイトルにそれぞれのスタイルを付ける",
      markdown: "[a][b]\n\n[b]: c \"d\"",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { dimColor: true },
              children: ["["],
            },
            {
              style: { color: "linkText" },
              children: ["a"],
            },
            {
              style: { dimColor: true },
              children: ["]"],
            },
            {
              style: { dimColor: true },
              children: ["["],
            },
            {
              style: { color: "referenceLabel" },
              children: ["b"],
            },
            {
              style: { dimColor: true },
              children: ["]"],
            },
          ],
        },
        "\n",
        "\n",
        {
          style: { dimColor: true },
          children: ["["],
        },
        {
          style: { color: "referenceLabel" },
          children: ["b"],
        },
        {
          style: { dimColor: true },
          children: ["]"],
        },
        {
          style: { dimColor: true },
          children: [":"],
        },
        " ",
        {
          style: { color: "definitionUrl" },
          children: ["c"],
        },
        " ",
        {
          style: { dimColor: true },
          children: ["\""],
        },
        {
          style: { color: "linkTitle" },
          children: ["d"],
        },
        {
          style: { dimColor: true },
          children: ["\""],
        },
      ],
    },
    {
      title: "本文が脚注の参照と定義のときラベルに参照リンクのラベルのスタイルを付ける",
      markdown: "[^a]\n\n[^a]: b",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { dimColor: true },
              children: ["["],
            },
            {
              style: { dimColor: true },
              children: ["^"],
            },
            {
              style: { color: "referenceLabel" },
              children: ["a"],
            },
            {
              style: { dimColor: true },
              children: ["]"],
            },
          ],
        },
        "\n",
        "\n",
        {
          style: { dimColor: true },
          children: ["["],
        },
        {
          style: { dimColor: true },
          children: ["^"],
        },
        {
          style: { color: "referenceLabel" },
          children: ["a"],
        },
        {
          style: { dimColor: true },
          children: ["]"],
        },
        {
          style: { dimColor: true },
          children: [":"],
        },
        " ",
        {
          style: { color: "paragraph" },
          children: ["b"],
        },
      ],
    },
    {
      title: "本文が自動リンクとautolink literalのときどちらにも自動リンクのスタイルを付ける",
      markdown: "<https://a.b> <c@d.ef> www.g.h",
      styledNodes: [
        {
          style: { color: "paragraph" },
          children: [
            {
              style: { dimColor: true },
              children: ["<"],
            },
            {
              style: { color: "autolink" },
              children: ["https://a.b"],
            },
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            {
              style: { dimColor: true },
              children: ["<"],
            },
            {
              style: { color: "autolink" },
              children: ["c@d.ef"],
            },
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            {
              style: { color: "autolink" },
              children: ["www.g.h"],
            },
          ],
        },
      ],
    },
    {
      title: "本文が引用と引用の外の段落のとき引用の中の段落には段落のスタイルを付けない",
      markdown: "> a\n\nb",
      styledNodes: [
        {
          style: { color: "quote" },
          children: [
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            "a",
          ],
        },
        "\n",
        "\n",
        {
          style: { color: "paragraph" },
          children: ["b"],
        },
      ],
    },
    {
      title: "本文がタスクリストのときマーカーとチェックボックスにリストのマーカーのスタイルを付ける",
      markdown: "- [x] a",
      styledNodes: [
        {
          style: { color: "list" },
          children: [
            {
              style: { color: "listMarker" },
              children: ["-"],
            },
            " ",
            {
              style: { color: "listMarker" },
              children: ["[", "x", "]"],
            },
            " a",
          ],
        },
      ],
    },
    {
      title: "本文が番号付きリストのとき番号と区切りにリストのマーカーのスタイルを付ける",
      markdown: "1. a",
      styledNodes: [
        {
          style: { color: "list" },
          children: [
            {
              style: { color: "listMarker" },
              children: ["1"],
            },
            {
              style: { color: "listMarker" },
              children: ["."],
            },
            " ",
            "a",
          ],
        },
      ],
    },
    {
      title: "本文が水平線のとき水平線のスタイルを付ける",
      markdown: "***",
      styledNodes: [
        {
          style: { color: "thematicBreak" },
          children: ["***"],
        },
      ],
    },
    {
      title: "本文がテーブルのとき区切りの記号だけを薄い色にする",
      markdown: "|a|\n|:-|",
      styledNodes: [
        {
          style: { dimColor: true },
          children: ["|"],
        },
        "a",
        {
          style: { dimColor: true },
          children: ["|"],
        },
        "\n",
        {
          style: { dimColor: true },
          children: ["|"],
        },
        {
          style: { dimColor: true },
          children: [":"],
        },
        {
          style: { dimColor: true },
          children: ["-"],
        },
        {
          style: { dimColor: true },
          children: ["|"],
        },
      ],
    },
    {
      title: "本文がフェンスのコードブロックのとき行ごとにコードブロックの色と背景色を付ける",
      markdown: "```js\na\n\nb\n```",
      styledNodes: [
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            {
              style: { dimColor: true },
              children: ["```"],
            },
            {
              style: { color: "fenceInfo" },
              children: ["js"],
            },
          ],
          codeLine: { isFirst: true, code: "a\n\nb" },
        },
        "\n",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: ["a"],
          codeLine: { isFirst: false },
        },
        "\n",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [],
          codeLine: { isFirst: false },
        },
        "\n",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: ["b"],
          codeLine: { isFirst: false },
        },
        "\n",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            {
              style: { dimColor: true },
              children: ["```"],
            },
          ],
          codeLine: { isFirst: false },
        },
      ],
    },
    {
      title: "本文が引用の中のフェンスのコードブロックのとき引用の記号をコードの行の外に置く",
      markdown: "> ```\n> a\n>\n> ```",
      styledNodes: [
        {
          style: { color: "quote" },
          children: [
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["```"],
                },
              ],
              codeLine: { isFirst: true, code: "a\n" },
            },
            "\n",
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: ["a"],
              codeLine: { isFirst: false },
            },
            "\n",
            {
              style: { dimColor: true },
              children: [">"],
            },
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: [],
              codeLine: { isFirst: false },
            },
            "\n",
            {
              style: { dimColor: true },
              children: [">"],
            },
            " ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["```"],
                },
              ],
              codeLine: { isFirst: false },
            },
          ],
        },
      ],
    },
    {
      title: "本文がリストの中のフェンスのコードブロックのときリストの字下げをコードの行の外に置く",
      markdown: "- ```\n  a\n  ```",
      styledNodes: [
        {
          style: { color: "list" },
          children: [
            {
              style: { color: "listMarker" },
              children: ["-"],
            },
            " ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["```"],
                },
              ],
              codeLine: { isFirst: true, code: "a" },
            },
            "\n",
            "  ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: ["a"],
              codeLine: { isFirst: false },
            },
            "\n",
            "  ",
            {
              style: { color: "fencedCode", backgroundColor: "background" },
              children: [
                {
                  style: { dimColor: true },
                  children: ["```"],
                },
              ],
              codeLine: { isFirst: false },
            },
          ],
        },
      ],
    },
    {
      title: "本文がインデントコードブロックのとき字下げをコードの行の外に置く",
      markdown: "    a\n  \n      b",
      styledNodes: [
        "    ",
        {
          style: { color: "indentedCode", backgroundColor: "background" },
          children: ["a"],
          codeLine: { isFirst: true, code: "a\n\n  b" },
        },
        "\n",
        "  ",
        {
          style: { color: "indentedCode", backgroundColor: "background" },
          children: [],
          codeLine: { isFirst: false },
        },
        "\n",
        "    ",
        {
          style: { color: "indentedCode", backgroundColor: "background" },
          children: ["  b"],
          codeLine: { isFirst: false },
        },
      ],
    },
    {
      title: "本文が字下げしたフェンスのコードブロックのとき閉じるフェンスの字下げもコードの行の外に置く",
      markdown: "  ```\n  a\n  ```",
      styledNodes: [
        "  ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            {
              style: { dimColor: true },
              children: ["```"],
            },
          ],
          codeLine: { isFirst: true, code: "a" },
        },
        "\n",
        "  ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: ["a"],
          codeLine: { isFirst: false },
        },
        "\n",
        "  ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            {
              style: { dimColor: true },
              children: ["```"],
            },
          ],
          codeLine: { isFirst: false },
        },
      ],
    },
    {
      title: "本文が改行で終わる閉じていないフェンスのコードブロックのとき改行の後にコードの行を作らない",
      markdown: "```\na\n",
      styledNodes: [
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            {
              style: { dimColor: true },
              children: ["```"],
            },
          ],
          codeLine: { isFirst: true, code: "a" },
        },
        "\n",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: ["a"],
          codeLine: { isFirst: false },
        },
        "\n",
      ],
    },
  ])("[positive] $title", ({ markdown, styledNodes }) => {
    const nodes = parseMarkdown(markdown);

    const result = toStyledNodes(theme, nodes, NO_HIGHLIGHT);

    expect(result).toEqual(styledNodes);
  });

  test("[positive] テーマがインラインコードに色を指定しないときテーマの既定の文字色を付ける", () => {
    const themeWithoutInlineCodeColor: MarkdownTheme = {
      ...theme,
      styles: { ...theme.styles, inlineCode: {} },
    };
    const nodes = parseMarkdown("`a`");

    const result = toStyledNodes(
      themeWithoutInlineCodeColor,
      nodes,
      NO_HIGHLIGHT,
    );

    expect(result).toEqual([
      {
        style: { color: "paragraph" },
        children: [
          {
            style: { color: "foreground", backgroundColor: "background" },
            children: [
              { style: { dimColor: true }, children: ["`"] },
              "a",
              { style: { dimColor: true }, children: ["`"] },
            ],
          },
        ],
      },
    ]);
  });

  test("[positive] テーマがコードブロックに色を指定しないときテーマの既定の文字色を付ける", () => {
    const themeWithoutCodeColor: MarkdownTheme = {
      ...theme,
      styles: { ...theme.styles, fencedCode: {} },
    };
    const nodes = parseMarkdown("~~~");

    const result = toStyledNodes(themeWithoutCodeColor, nodes, NO_HIGHLIGHT);

    expect(result).toEqual([
      {
        style: { color: "foreground", backgroundColor: "background" },
        children: [{ style: { dimColor: true }, children: ["~~~"] }],
        codeLine: { isFirst: true, code: "" },
      },
    ]);
  });

  test("[positive] 言語名のあるフェンスのコードブロックのとき本文の行をハイライトのトークンに置き換える", () => {
    const highlightCode = mock<HighlightCode>(() => [
      [
        { content: "a", style: { color: "first" } },
        { content: " b", style: { color: "second", italic: true } },
      ],
      [],
      [{ content: "c", style: { color: "third" } }],
    ]);
    const nodes = parseMarkdown("```js\na b\n\nc\n```");

    const result = toStyledNodes(theme, nodes, {
      ...NO_HIGHLIGHT,
      highlightCode,
    });

    expect(result).toEqual([
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [
          { style: { dimColor: true }, children: ["```"] },
          { style: { color: "fenceInfo" }, children: ["js"] },
        ],
        codeLine: { isFirst: true, code: "a b\n\nc" },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [
          { style: { color: "first" }, children: ["a"] },
          { style: { color: "second", italic: true }, children: [" b"] },
        ],
        codeLine: { isFirst: false },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [],
        codeLine: { isFirst: false },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [{ style: { color: "third" }, children: ["c"] }],
        codeLine: { isFirst: false },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [
          { style: { dimColor: true }, children: ["```"] },
        ],
        codeLine: { isFirst: false },
      },
    ]);
    expect(highlightCode.mock.calls).toEqual([["js", "a b\n\nc"]]);
  });

  test("[positive] フェンスの言語名に言語色があるとき言語名の色だけを言語色に置き換える", () => {
    const themeWithItalicFenceInfo: MarkdownTheme = {
      ...theme,
      styles: {
        ...theme.styles,
        fenceInfo: { color: "fenceInfo", italic: true },
      },
    };
    const toLanguageColor = mock<Highlight["toLanguageColor"]>(
      () => "languageColor",
    );
    const nodes = parseMarkdown("```Js meta\n```");

    const result = toStyledNodes(themeWithItalicFenceInfo, nodes, {
      ...NO_HIGHLIGHT,
      toLanguageColor,
    });

    expect(result).toEqual([
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [
          { style: { dimColor: true }, children: ["```"] },
          {
            style: { color: "languageColor", italic: true },
            children: ["Js"],
          },
          " ",
          "meta",
        ],
        codeLine: { isFirst: true, code: "" },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [{ style: { dimColor: true }, children: ["```"] }],
        codeLine: { isFirst: false },
      },
    ]);
    expect(toLanguageColor.mock.calls).toEqual([["Js"]]);
  });

  test("[positive] 引用の中のフェンスのコードブロックのとき引用の記号を除いたコードをハイライトする", () => {
    const highlightCode = mock<HighlightCode>(() => [
      [{ content: "a", style: { color: "first" } }],
      [{ content: "b", style: { color: "second" } }],
    ]);
    const nodes = parseMarkdown("> ```js\n> a\n> b");

    const result = toStyledNodes(theme, nodes, {
      ...NO_HIGHLIGHT,
      highlightCode,
    });

    expect(result).toEqual([{
      style: { color: "quote" },
      children: [
        {
          style: { dimColor: true },
          children: [">"],
        },
        " ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [
            { style: { dimColor: true }, children: ["```"] },
            { style: { color: "fenceInfo" }, children: ["js"] },
          ],
          codeLine: { isFirst: true, code: "a\nb" },
        },
        "\n",
        {
          style: { dimColor: true },
          children: [">"],
        },
        " ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [{ style: { color: "first" }, children: ["a"] }],
          codeLine: { isFirst: false },
        },
        "\n",
        {
          style: { dimColor: true },
          children: [">"],
        },
        " ",
        {
          style: { color: "fencedCode", backgroundColor: "background" },
          children: [{ style: { color: "second" }, children: ["b"] }],
          codeLine: { isFirst: false },
        },
      ],
    }]);
    expect(highlightCode.mock.calls).toEqual([["js", "a\nb"]]);
  });

  test("[positive] 言語名のないフェンスのコードブロックとインデントコードブロックのときハイライトを呼び出さずコードをそのまま返す", () => {
    const highlightCode = mock<HighlightCode>(() => [
      [{ content: "highlighted", style: { color: "first" } }],
    ]);
    const nodes = parseMarkdown("```\na\n```\n\n    b");

    const result = toStyledNodes(theme, nodes, {
      ...NO_HIGHLIGHT,
      highlightCode,
    });

    expect(result).toEqual([
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [{ style: { dimColor: true }, children: ["```"] }],
        codeLine: { isFirst: true, code: "a" },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: ["a"],
        codeLine: { isFirst: false },
      },
      "\n",
      {
        style: { color: "fencedCode", backgroundColor: "background" },
        children: [{ style: { dimColor: true }, children: ["```"] }],
        codeLine: { isFirst: false },
      },
      "\n",
      "\n",
      "    ",
      {
        style: { color: "indentedCode", backgroundColor: "background" },
        children: ["b"],
        codeLine: { isFirst: true, code: "b" },
      },
    ]);
    expect(highlightCode.mock.calls).toEqual([]);
  });
});
