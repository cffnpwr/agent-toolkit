import type { NodeStyle } from "./nodeStyle.ts";
import type { CodeLineMark, StyledNode } from "./styledNode.ts";

const LINE_ENDING = /\r\n|\n|\r/;
const BLANK_LINE = " ";
const TAB = "\t";
// CommonMarkがブロックの構造の判定で使用するタブストップの間隔
const TAB_STOP = 4;

type CodeLine = {
  prefix: readonly StyledNode[];
  children: readonly StyledNode[];
};

type FoundCodeLine = CodeLine & {
  style: NodeStyle;
  mark: CodeLineMark;
};

type BlockLines = {
  type: "text";
  lines: StyledNode[][];
} | {
  type: "code";
  style: NodeStyle;
  code: string;
  lines: CodeLine[];
};

export type StyledBlock = {
  type: "text";
  nodes: readonly StyledNode[];
} | {
  type: "code";
  style: NodeStyle;
  code: string;
  prefixWidth: number;
  lines: readonly CodeLine[];
};

const toText = (node: StyledNode): string => {
  return typeof node === "string" ? node : node.children.map(toText).join("");
};

const toTextLines = (text: string): StyledNode[][] => {
  return text.split(LINE_ENDING).map((line) => (line === "" ? [] : [line]));
};

const toSpanLines = (
  span: Exclude<StyledNode, string>,
  childLines: readonly StyledNode[][],
): StyledNode[][] => {
  // コードの空行を背景色付きの行として描画するため、行をまたがないノードは子が空でも削除しない
  if (childLines.length === 1) {
    return [[span]];
  }

  return childLines.map((children) => {
    return children.length === 0 ? [] : [{ ...span, children }];
  });
};

const toLines = (nodes: readonly StyledNode[]): StyledNode[][] => {
  const lines: StyledNode[][] = [[]];
  for (const node of nodes) {
    const [first = [], ...rest] = typeof node === "string"
      ? toTextLines(node)
      : toSpanLines(node, toLines(node.children));
    lines.at(-1)?.push(...first);
    lines.push(...rest);
  }

  return lines;
};

const findCodeLine = (
  line: readonly StyledNode[],
): FoundCodeLine | undefined => {
  for (const [index, node] of line.entries()) {
    if (typeof node === "string") {
      continue;
    }

    const preceding = line.slice(0, index);
    if (node.codeLine !== undefined) {
      return {
        prefix: preceding,
        children: node.children.length === 0 ? [BLANK_LINE] : node.children,
        style: node.style,
        mark: node.codeLine,
      };
    }

    const codeLine = findCodeLine(node.children);
    if (codeLine !== undefined) {
      const prefix = codeLine.prefix.length === 0
        ? preceding
        : [...preceding, { style: node.style, children: codeLine.prefix }];

      return { ...codeLine, prefix };
    }
  }

  return undefined;
};

const expandTabs = (text: string, startColumn: number): string => {
  return [...text].reduce((expanded, character) => {
    const column = startColumn + expanded.length;

    return character === TAB
      ? expanded + " ".repeat(TAB_STOP - (column % TAB_STOP))
      : expanded + character;
  }, "");
};

// 接頭辞の幅を文字数で指定するため、表示幅が文字数と異なるタブを空白に置換
const toTabExpandedNodes = (
  nodes: readonly StyledNode[],
  startColumn: number,
): StyledNode[] => {
  const expandedNodes: StyledNode[] = [];
  for (const node of nodes) {
    const column = startColumn + expandedNodes.map(toText).join("").length;
    expandedNodes.push(
      typeof node === "string"
        ? expandTabs(node, column)
        : { ...node, children: toTabExpandedNodes(node.children, column) },
    );
  }

  return expandedNodes;
};

const toBlockLines = (nodes: readonly StyledNode[]): BlockLines[] => {
  const blocks: BlockLines[] = [];
  for (const line of toLines(nodes)) {
    const codeLine = findCodeLine(line);
    const lastBlock = blocks.at(-1);
    if (codeLine === undefined && lastBlock?.type === "text") {
      lastBlock.lines.push(line);
      continue;
    }
    if (codeLine === undefined) {
      blocks.push({ type: "text", lines: [line] });
      continue;
    }

    const { children, style, mark } = codeLine;
    const prefix = toTabExpandedNodes(codeLine.prefix, 0);
    if (mark.isFirst) {
      const lines = [{ prefix, children }];
      blocks.push({ type: "code", style, code: mark.code, lines });
      continue;
    }
    if (lastBlock?.type !== "code") {
      throw new Error("A code line has no first line of its code block");
    }
    lastBlock.lines.push({ prefix, children });
  }

  return blocks;
};

export const toStyledBlocks = (
  nodes: readonly StyledNode[],
): StyledBlock[] => toBlockLines(nodes).map((block) => {
  if (block.type === "text") {
    const textNodes = block.lines.flatMap((line, index) => {
      return index === 0 ? line : ["\n", ...line];
    });

    // 空の`Text`は行として表示されないため、本文のブロックが空行だけの場合は内容を空白1つに置換
    return {
      type: "text",
      nodes: textNodes.length === 0 ? [BLANK_LINE] : textNodes,
    };
  }

  return {
    ...block,
    // 行によって接頭辞の文字数が異なるため、最も長い接頭辞の幅にそろえる
    prefixWidth: block.lines.reduce(
      (width, { prefix }) => Math.max(width, prefix.map(toText).join("").length),
      0,
    ),
  };
});
