import type { TokenType } from "micromark-util-types";

import type { MdNode } from "../markdown/parse.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { NodeStyle } from "./nodeStyle.ts";

import { toNodeStyle } from "./nodeStyle.ts";

export type StyledNode = string | {
  style: NodeStyle;
  children: readonly StyledNode[];
};

const toStyledNode = (
  theme: MarkdownTheme,
  node: MdNode,
  ancestorTypes: readonly TokenType[],
): StyledNode[] => {
  if (node.type === "Text") {
    return [node.raw];
  }

  const childAncestorTypes = [...ancestorTypes, node.type];
  const children = node.children.flatMap(
    (child) => toStyledNode(theme, child, childAncestorTypes),
  );
  const style = toNodeStyle(theme, node, ancestorTypes);

  return Object.keys(style).length === 0 ? children : [{ style, children }];
};

export const toStyledNodes = (
  theme: MarkdownTheme,
  nodes: readonly MdNode[],
): StyledNode[] => nodes.flatMap((node) => toStyledNode(theme, node, []));
