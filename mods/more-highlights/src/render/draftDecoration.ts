import type { Highlight } from "../highlight/codeHighlighter.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { StyledNode } from "./styledNode.ts";

import {
  parseMarkdownWithin,
  toFenceLanguageNames,
} from "../markdown/parse.ts";

import { toStyledNodes } from "./styledNode.ts";

type LoadHighlight = (languageNames: readonly string[]) => Promise<Highlight>;

export type DraftDecoration = {
  start: number;
  end: number;
  color?: string;
  backgroundColor?: string;
  bold?: true;
  dimColor?: true;
  italic?: true;
  underline?: true;
  strikethrough?: true;
};

export const toDraftDecorations = (
  nodes: readonly StyledNode[],
): DraftDecoration[] => {
  const decorations: DraftDecoration[] = [];
  let offset = 0;

  const addDecorations = (node: StyledNode): void => {
    if (typeof node === "string") {
      offset += node.length;

      return;
    }

    const { weight, ...style } = node.style;
    const start = offset;
    // 範囲が重なる装飾は配列で後にあるものが優先されるため、親の装飾を子の装飾より前に追加
    const index = decorations.push({ start, end: start }) - 1;
    node.children.forEach(addDecorations);
    decorations[index] = {
      start,
      end: offset,
      ...style,
      ...(weight === "bold" && { bold: true }),
    };
  };
  nodes.forEach(addDecorations);

  return decorations.filter(({ start, end }) => end > start);
};

export const decorateDraft = async (
  theme: MarkdownTheme,
  loadHighlight: LoadHighlight,
  isExpired: () => boolean,
  text: string,
): Promise<DraftDecoration[]> => {
  const nodes = parseMarkdownWithin(text, isExpired);
  if (nodes === undefined) {
    return [];
  }

  const highlight = await loadHighlight(toFenceLanguageNames(nodes));

  return toDraftDecorations(toStyledNodes(theme, nodes, highlight));
};
