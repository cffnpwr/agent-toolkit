import stringWidth from "string-width";

import type { MdNode } from "../parse.ts";

import { toRaw } from "../parse.ts";

const MIN_DELIMITER_FILLER_LENGTH = 1;
const WIDE_CHARACTER_WIDTH = 2;

export const DEFAULT_ALIGNMENT = "left";

export type Alignment = "left" | "center" | "right";

export type Column = {
  width: number;
  alignment: Alignment;
};

type CellParts = {
  indent: readonly MdNode[];
  opening: readonly MdNode[];
  leadingSpaces: readonly MdNode[];
  content: readonly MdNode[];
  trailingSpaces: readonly MdNode[];
  closing: readonly MdNode[];
};

export const toChildren = (node: MdNode): readonly MdNode[] => {
  return node.type === "Text" ? [] : node.children;
};

export const replaceChildren = (
  node: MdNode,
  children: readonly MdNode[],
): MdNode => {
  return node.type === "Text" ? node : { ...node, children };
};

export const toWidth = (nodes: readonly MdNode[]): number => {
  return stringWidth(nodes.map(toRaw).join(""));
};

export const toCellParts = (cell: MdNode): CellParts => {
  const children = toChildren(cell);
  const types = children.map(({ type }) => type);
  const indentEnd = types.findIndex((type) => type !== "linePrefix");
  const openingEnd = types[indentEnd] === "tableCellDivider"
    ? indentEnd + 1
    : indentEnd;
  const lastDividerIndex = types.lastIndexOf("tableCellDivider");
  const closingStart = lastDividerIndex >= openingEnd
    ? lastDividerIndex
    : children.length;
  const contentIndex = types.indexOf("tableContent");
  // 内容のないセルでは両端の`|`の間の空白をすべて内容の前の空白として処理
  const contentStart = contentIndex === -1 ? closingStart : contentIndex;
  const contentEnd = contentIndex === -1 ? closingStart : contentIndex + 1;

  return {
    indent: children.slice(0, indentEnd),
    opening: children.slice(indentEnd, openingEnd),
    leadingSpaces: children.slice(openingEnd, contentStart),
    content: children.slice(contentStart, contentEnd),
    trailingSpaces: children.slice(contentEnd, closingStart),
    closing: children.slice(closingStart),
  };
};

export const toDelimiterMarkers = (content: readonly MdNode[]): MdNode[] => {
  return content
    .flatMap(toChildren)
    .filter(({ type }) => type === "tableDelimiterMarker");
};

export const toIndent = (cell: MdNode): readonly MdNode[] => {
  return toCellParts(cell).indent;
};

export const toBorderWidth = (cell: MdNode): number => {
  const { opening, closing } = toCellParts(cell);

  return toWidth([...opening, ...closing]);
};

export const toCellWidth = (cell: MdNode): number => {
  const { leadingSpaces, content, trailingSpaces } = toCellParts(cell);

  return toWidth([...leadingSpaces, ...content, ...trailingSpaces]);
};

export const toMinCellWidth = (cell: MdNode): number => {
  const { leadingSpaces, content, trailingSpaces } = toCellParts(cell);
  const spaceWidth = toWidth([...leadingSpaces, ...trailingSpaces]);
  if (cell.type === "tableDelimiter") {
    const markerWidth = toWidth(toDelimiterMarkers(content));

    return spaceWidth + markerWidth + MIN_DELIMITER_FILLER_LENGTH;
  }

  // 幅が2桁の文字を1行に表示できるように、内容の幅を2桁より狭くしない
  return spaceWidth + Math.min(toWidth(content), WIDE_CHARACTER_WIDTH);
};

export const toAlignment = (delimiterCell: MdNode): Alignment => {
  const types = toCellParts(delimiterCell).content
    .flatMap(toChildren)
    .map(({ type }) => type);
  const fillerIndex = types.indexOf("tableDelimiterFiller");
  const isLeft = types.slice(0, fillerIndex).includes("tableDelimiterMarker");
  const isRight = types.slice(fillerIndex).includes("tableDelimiterMarker");
  if (isLeft && isRight) {
    return "center";
  }

  return isRight ? "right" : DEFAULT_ALIGNMENT;
};
