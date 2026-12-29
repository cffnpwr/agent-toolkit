import { describe, expect, test } from "bun:test";

import type { StyledBlock } from "./styledBlock.ts";
import type { StyledNode } from "./styledNode.ts";

import { toStyledBlocks } from "./styledBlock.ts";

type BlockCase = {
  title: string;
  nodes: StyledNode[];
  blocks: StyledBlock[];
};

describe("toStyledBlocks", () => {
  test.each<BlockCase>([
    {
      title: "本文が1行のとき1つの本文のブロックにする",
      nodes: ["a"],
      blocks: [{ type: "text", nodes: ["a"] }],
    },
    {
      title: "本文が空のとき空白だけの本文のブロックにする",
      nodes: [],
      blocks: [{ type: "text", nodes: [" "] }],
    },
    {
      title: "本文が3種類の改行と空行を含むとき行を改行でつないだ1つの本文のブロックにする",
      nodes: ["a\r\nb\rc\n\nd"],
      blocks: [
        { type: "text", nodes: ["a", "\n", "b", "\n", "c", "\n", "\n", "d"] },
      ],
    },
    {
      title: "スタイルを持つノードが行をまたぐとき行ごとにノードを複製する",
      nodes: [
        {
          style: { color: "a" },
          children: ["b", { style: { italic: true }, children: ["c\nd"] }, "\n"],
        },
        "e",
      ],
      blocks: [
        {
          type: "text",
          nodes: [
            {
              style: { color: "a" },
              children: ["b", { style: { italic: true }, children: ["c"] }],
            },
            "\n",
            {
              style: { color: "a" },
              children: [{ style: { italic: true }, children: ["d"] }],
            },
            "\n",
            "e",
          ],
        },
      ],
    },
    {
      title: "本文の行の間にコードブロックがあるとき本文のブロックを分けてコードの行を1つのブロックにする",
      nodes: [
        "a\n",
        { style: { color: "b" }, children: ["c"], codeLine: { isFirst: true, code: "code1" } },
        "\n",
        { style: { color: "b" }, children: [], codeLine: { isFirst: false } },
        "\nd\ne",
      ],
      blocks: [
        { type: "text", nodes: ["a"] },
        {
          type: "code",
          style: { color: "b" },
          code: "code1",
          prefixWidth: 0,
          lines: [
            { prefix: [], children: ["c"] },
            { prefix: [], children: [" "] },
          ],
        },
        { type: "text", nodes: ["d", "\n", "e"] },
      ],
    },
    {
      title: "コードブロックの前後に空行があるとき空行を本文のブロックに含める",
      nodes: [
        "a\n\n",
        { style: { color: "b" }, children: ["c"], codeLine: { isFirst: true, code: "code2" } },
        "\n\n",
        { style: { color: "b" }, children: ["d"], codeLine: { isFirst: true, code: "code3" } },
        "\n\ne",
      ],
      blocks: [
        { type: "text", nodes: ["a", "\n"] },
        {
          type: "code",
          style: { color: "b" },
          code: "code2",
          prefixWidth: 0,
          lines: [{ prefix: [], children: ["c"] }],
        },
        { type: "text", nodes: [" "] },
        {
          type: "code",
          style: { color: "b" },
          code: "code3",
          prefixWidth: 0,
          lines: [{ prefix: [], children: ["d"] }],
        },
        { type: "text", nodes: ["\n", "e"] },
      ],
    },
    {
      title: "2つのコードブロックが連続するとき最初の行ごとにブロックを分ける",
      nodes: [
        { style: { color: "a" }, children: ["b"], codeLine: { isFirst: true, code: "code4" } },
        "\n",
        { style: { color: "a" }, children: ["c"], codeLine: { isFirst: false } },
        "\n",
        { style: { color: "d" }, children: ["e"], codeLine: { isFirst: true, code: "code5" } },
      ],
      blocks: [
        {
          type: "code",
          style: { color: "a" },
          code: "code4",
          prefixWidth: 0,
          lines: [
            { prefix: [], children: ["b"] },
            { prefix: [], children: ["c"] },
          ],
        },
        {
          type: "code",
          style: { color: "d" },
          code: "code5",
          prefixWidth: 0,
          lines: [{ prefix: [], children: ["e"] }],
        },
      ],
    },
    {
      title: "コードの行がスタイルを持つノードの中にあるとき前にあるノードを接頭辞にして最も長い接頭辞の幅を返す",
      nodes: [
        {
          style: { color: "a" },
          children: [
            { style: { dimColor: true }, children: [">"] },
            " ",
            { style: { color: "b" }, children: ["c"], codeLine: { isFirst: true, code: "code6" } },
            "\n",
            { style: { dimColor: true }, children: [">"] },
            {
              style: { color: "d" },
              children: [
                "  ",
                { style: { color: "b" }, children: ["e"], codeLine: { isFirst: false } },
                "\n",
                { style: { color: "b" }, children: ["f"], codeLine: { isFirst: false } },
              ],
            },
            "\n",
            ">",
            {
              style: { color: "d" },
              children: [
                { style: { color: "b" }, children: ["g"], codeLine: { isFirst: false } },
              ],
            },
          ],
        },
      ],
      blocks: [
        {
          type: "code",
          style: { color: "b" },
          code: "code6",
          prefixWidth: 3,
          lines: [
            {
              prefix: [
                {
                  style: { color: "a" },
                  children: [
                    { style: { dimColor: true }, children: [">"] },
                    " ",
                  ],
                },
              ],
              children: ["c"],
            },
            {
              prefix: [
                {
                  style: { color: "a" },
                  children: [
                    { style: { dimColor: true }, children: [">"] },
                    { style: { color: "d" }, children: ["  "] },
                  ],
                },
              ],
              children: ["e"],
            },
            { prefix: [], children: ["f"] },
            {
              prefix: [{ style: { color: "a" }, children: [">"] }],
              children: ["g"],
            },
          ],
        },
      ],
    },
    {
      title: "コードブロックの接頭辞が空白だけのとき最も長い接頭辞の幅を返す",
      nodes: [
        "    ",
        { style: { color: "a" }, children: ["b"], codeLine: { isFirst: true, code: "code7" } },
        "\n",
        "  ",
        { style: { color: "a" }, children: [], codeLine: { isFirst: false } },
        "\n",
        { style: { color: "a" }, children: ["c"], codeLine: { isFirst: false } },
      ],
      blocks: [
        {
          type: "code",
          style: { color: "a" },
          code: "code7",
          prefixWidth: 4,
          lines: [
            { prefix: ["    "], children: ["b"] },
            { prefix: ["  "], children: [" "] },
            { prefix: [], children: ["c"] },
          ],
        },
      ],
    },
    {
      title: "コードブロックの接頭辞がタブを含むときタブを4桁ごとのタブストップまでの空白に置換する",
      nodes: [
        { style: { dimColor: true }, children: [">"] },
        { style: { color: "f" }, children: ["\t"] },
        { style: { color: "a" }, children: ["b"], codeLine: { isFirst: true, code: "code8" } },
        "\n",
        { style: { color: "c" }, children: [" > \t", "\t"] },
        { style: { color: "a" }, children: ["d\te"], codeLine: { isFirst: false } },
      ],
      blocks: [
        {
          type: "code",
          style: { color: "a" },
          code: "code8",
          prefixWidth: 8,
          lines: [
            {
              prefix: [
                { style: { dimColor: true }, children: [">"] },
                { style: { color: "f" }, children: ["   "] },
              ],
              children: ["b"],
            },
            {
              prefix: [{ style: { color: "c" }, children: [" >  ", "    "] }],
              children: ["d\te"],
            },
          ],
        },
      ],
    },
  ])("[positive] $title", ({ nodes, blocks }) => {
    const result = toStyledBlocks(nodes);

    expect(result).toEqual(blocks);
  });
});
