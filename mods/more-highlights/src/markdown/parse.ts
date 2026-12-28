import type { Event, TokenType } from "micromark-util-types";

import { parse, postprocess, preprocess } from "micromark";
import { gfmAutolinkLiteral } from "micromark-extension-gfm-autolink-literal";
import { gfmFootnote } from "micromark-extension-gfm-footnote";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import { gfmTable } from "micromark-extension-gfm-table";
import { gfmTaskListItem } from "micromark-extension-gfm-task-list-item";

const BYTE_ORDER_MARK = "\uFEFF";
const CARRIAGE_RETURN_LINE_FEED = "\r\n";

const LINE_ENDING_TYPES: readonly TokenType[] = [
  "lineEnding",
  "lineEndingBlank",
];

const EXTENSIONS = [
  gfmAutolinkLiteral(),
  gfmFootnote(),
  gfmStrikethrough(),
  gfmTable(),
  gfmTaskListItem(),
];

export type MdNode = {
  type: TokenType;
  children: readonly MdNode[];
} | {
  type: "Text";
  raw: string;
};

const toLineEnding = (text: string, offset: number): string => {
  const isCrlf = text.startsWith(CARRIAGE_RETURN_LINE_FEED, offset);

  return isCrlf ? CARRIAGE_RETURN_LINE_FEED : text.charAt(offset);
};

const toNodes = (text: string, events: readonly Event[]): MdNode[] => {
  // micromarkが返す位置は先頭のBOMを除いた文字列での位置
  const firstTokenOffset = text.startsWith(BYTE_ORDER_MARK)
    ? BYTE_ORDER_MARK.length
    : 0;
  const remainingEvents = events.values();
  let position = 0;

  const readSiblings = (): MdNode[] => {
    const siblings: MdNode[] = [];

    for (const [phase, token] of remainingEvents) {
      const start = firstTokenOffset + token.start.offset;
      // 引用・リストの中の行末のトークンは次の行の`>`・字下げまで含むため、範囲を改行文字だけに限定
      const end = LINE_ENDING_TYPES.includes(token.type)
        ? start + toLineEnding(text, start).length
        : firstTokenOffset + token.end.offset;
      const offset = phase === "enter" ? start : end;
      if (offset > position) {
        siblings.push({ type: "Text", raw: text.slice(position, offset) });
        position = offset;
      }

      if (phase === "exit") {
        return siblings;
      }
      siblings.push({ type: token.type, children: readSiblings() });
    }

    return siblings;
  };

  return readSiblings();
};

export const toRaw = (node: MdNode): string => {
  return node.type === "Text" ? node.raw : node.children.map(toRaw).join("");
};

export const toFenceLanguageNames = (nodes: readonly MdNode[]): string[] => {
  return nodes.flatMap((node) => {
    if (node.type === "Text") {
      return [];
    }

    return node.type === "codeFencedFenceInfo"
      ? [toRaw(node)]
      : toFenceLanguageNames(node.children);
  });
};

export const parseMarkdown = (text: string): MdNode[] => {
  const chunks = preprocess()(text, undefined, true);
  const events = postprocess(
    parse({ extensions: EXTENSIONS }).document().write(chunks),
  );

  return toNodes(text, events);
};
