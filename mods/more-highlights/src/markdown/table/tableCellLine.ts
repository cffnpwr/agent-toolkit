import stringWidth from "string-width";

import type { MdNode } from "../parse.ts";

import type { Alignment, Column } from "./tableCell.ts";

import { toRaw } from "../parse.ts";

import { toLineRanges } from "./lineBreak.ts";
import { toNodeLines } from "./nodeLine.ts";
import { toCellParts, toDelimiterMarkers, toWidth } from "./tableCell.ts";

const PADDING = " ";
const DELIMITER_FILLER = "-";
const LEADING_PADDING_LENGTHS: Record<Alignment, (length: number) => number> = {
  left: () => 0,
  center: (length) => Math.floor(length / 2),
  right: (length) => length,
};

const toFilling = (character: string, length: number): MdNode[] => {
  return length === 0 ? [] : [{ type: "Text", raw: character.repeat(length) }];
};

const resizeFiller = (node: MdNode, length: number): MdNode => {
  if (node.type === "Text") {
    return node;
  }
  if (node.type === "tableDelimiterFiller") {
    return { ...node, children: toFilling(DELIMITER_FILLER, length) };
  }

  return {
    ...node,
    children: node.children.map((child) => resizeFiller(child, length)),
  };
};

const toContentLines = (
  content: readonly MdNode[],
  maxWidth: number,
): (readonly MdNode[])[] => {
  const text = content.map(toRaw).join("");

  return stringWidth(text) <= maxWidth
    ? [content]
    : toNodeLines(content, toLineRanges(text, maxWidth));
};

export const toCellLines = (
  cell: MdNode,
  { width, alignment }: Column,
): MdNode[][] => {
  const {
    opening,
    leadingSpaces,
    content,
    trailingSpaces,
    closing,
  } = toCellParts(cell);
  const contentWidth = width - toWidth([...leadingSpaces, ...trailingSpaces]);
  if (cell.type === "tableDelimiter") {
    const fillerLength = contentWidth - toWidth(toDelimiterMarkers(content));
    const resizedContent = content.map(
      (node) => resizeFiller(node, fillerLength),
    );

    return [[
      ...opening,
      ...leadingSpaces,
      ...resizedContent,
      ...trailingSpaces,
      ...closing,
    ]];
  }

  return toContentLines(content, contentWidth).map((line) => {
    const length = contentWidth - toWidth(line);
    const leadingLength = LEADING_PADDING_LENGTHS[alignment](length);

    return [
      ...opening,
      ...toFilling(PADDING, leadingLength),
      ...leadingSpaces,
      ...line,
      ...trailingSpaces,
      ...toFilling(PADDING, length - leadingLength),
      ...closing,
    ];
  });
};

export const toBlankCellLine = (cell: MdNode, { width }: Column): MdNode[] => {
  const { opening, closing } = toCellParts(cell);

  return [...opening, ...toFilling(PADDING, width), ...closing];
};

export const toSeparatorCellLine = (
  delimiterCell: MdNode,
  { width }: Column,
): MdNode[] => {
  const { opening, closing } = toCellParts(delimiterCell);
  const filler: MdNode = {
    type: "tableDelimiterFiller",
    children: toFilling(DELIMITER_FILLER, width),
  };

  return [...opening, filler, ...closing];
};
