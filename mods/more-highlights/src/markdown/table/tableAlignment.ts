import stringWidth from "string-width";

import type { MdNode } from "../parse.ts";

import { toRaw } from "../parse.ts";

import { alignTable } from "./tableLayout.ts";

const LINE_ENDING = /\r\n|\n|\r/;

export type TableLimit = {
  maxLineWidth: number;
  maxAddedLength: number;
};

export type AlignedTables = {
  nodes: readonly MdNode[];
  addedLength: number;
};

export const alignTables = (
  nodes: readonly MdNode[],
  { maxLineWidth, maxAddedLength }: TableLimit,
): AlignedTables => {
  let precedingText = "";
  let addedLength = 0;

  const advanceLine = (text: string): void => {
    const [firstLine = "", ...restLines] = text.split(LINE_ENDING);
    precedingText = restLines.at(-1) ?? precedingText + firstLine;
  };
  const alignNode = (node: MdNode): MdNode => {
    if (node.type === "Text") {
      advanceLine(node.raw);

      return node;
    }
    if (node.type !== "table") {
      return { ...node, children: node.children.map(alignNode) };
    }

    const table = alignTable(node, stringWidth(precedingText), maxLineWidth);
    addedLength += toRaw(table).length - toRaw(node).length;

    return table;
  };
  const alignedNodes = nodes.map(alignNode);

  return addedLength > maxAddedLength
    ? { nodes, addedLength: 0 }
    : { nodes: alignedNodes, addedLength };
};
