import { describe, expect, test } from "bun:test";

import type { TokenType } from "micromark-util-types";

import type { MdNode } from "../parse.ts";

import type { LineRange } from "./lineBreak.ts";

import { toNodeLines } from "./nodeLine.ts";

type NodeLineCase = {
  title: string;
  nodes: MdNode[];
  ranges: LineRange[];
  nodeLines: MdNode[][];
};

const token = (type: TokenType, ...children: MdNode[]): MdNode => ({
  type,
  children,
});

const text = (raw: string): MdNode => ({ type: "Text", raw });

describe("toNodeLines", () => {
  test.each<NodeLineCase>([
    {
      title: "1つの行が複数のノードの全体を含むときノードを分割しない",
      nodes: [token("data", text("ab")), token("data", text("cde"))],
      ranges: [{ start: 0, end: 5, width: 5 }],
      nodeLines: [[token("data", text("ab")), token("data", text("cde"))]],
    },
    {
      title: "行の境界がノードの境界と同じときノードを分割せず行に分ける",
      nodes: [token("data", text("ab")), token("data", text("cd"))],
      ranges: [
        { start: 0, end: 2, width: 2 },
        { start: 2, end: 4, width: 2 },
      ],
      nodeLines: [[token("data", text("ab"))], [token("data", text("cd"))]],
    },
    {
      title: "行と行の間にどの行にも含まれない文字があるときその文字を除いて文字列を分割する",
      nodes: [text("ab cd")],
      ranges: [
        { start: 0, end: 2, width: 2 },
        { start: 3, end: 5, width: 2 },
      ],
      nodeLines: [[text("ab")], [text("cd")]],
    },
    {
      title: "子を持つノードが複数の行にまたがるとき行ごとに同じ種類のノードへ分割する",
      nodes: [
        token(
          "strong",
          token("strongSequence", text("**")),
          token("strongText", token("data", text("c d"))),
          token("strongSequence", text("**")),
        ),
      ],
      ranges: [
        { start: 0, end: 3, width: 3 },
        { start: 4, end: 7, width: 3 },
      ],
      nodeLines: [
        [
          token(
            "strong",
            token("strongSequence", text("**")),
            token("strongText", token("data", text("c"))),
          ),
        ],
        [
          token(
            "strong",
            token("strongText", token("data", text("d"))),
            token("strongSequence", text("**")),
          ),
        ],
      ],
    },
    {
      title: "ノードの全体がどの行にも含まれないときそのノードを除く",
      nodes: [
        token(
          "codeText",
          token("codeTextSequence", text("`")),
          token("codeTextData", text("a")),
          token("codeTextSequence", text("`")),
        ),
        token("data", text(" ")),
        token("data", text("b")),
      ],
      ranges: [
        { start: 0, end: 3, width: 3 },
        { start: 4, end: 5, width: 1 },
      ],
      nodeLines: [
        [
          token(
            "codeText",
            token("codeTextSequence", text("`")),
            token("codeTextData", text("a")),
            token("codeTextSequence", text("`")),
          ),
        ],
        [token("data", text("b"))],
      ],
    },
  ])("[positive] $title", ({ nodes, ranges, nodeLines }) => {
    const result = toNodeLines(nodes, ranges);

    expect(result).toEqual(nodeLines);
  });
});
