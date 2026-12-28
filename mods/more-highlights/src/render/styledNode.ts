import type { TokenType } from "micromark-util-types";

import type {
  Highlight,
  HighlightCode,
} from "../highlight/codeHighlighter.ts";
import type { MdNode } from "../markdown/parse.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { NodeStyle } from "./nodeStyle.ts";

import { toFenceLanguageNames, toRaw } from "../markdown/parse.ts";

import { toNodeStyle } from "./nodeStyle.ts";

const CODE_BLOCK_TYPES: readonly TokenType[] = ["codeFenced", "codeIndented"];

const CODE_LINE_PREFIX_TYPES: readonly MdNode["type"][] = [
  "blockQuotePrefix",
  "listItemIndent",
  "linePrefix",
];

type CodeLine = {
  prefix: readonly MdNode[];
  code: readonly MdNode[];
  lineEnding: readonly MdNode[];
};

export type CodeLineMark = {
  isFirst: true;
  code: string;
} | {
  isFirst: false;
};

export type StyledNode = string | {
  style: NodeStyle;
  children: readonly StyledNode[];
  codeLine?: CodeLineMark;
};

// 閉じるフェンスの字下げはフェンスの中にあるため、フェンスの前に取り出す
const toLineChildren = (child: MdNode): MdNode[] => {
  if (child.type !== "codeFencedFence") {
    return [child];
  }

  const isLinePrefix = (node: MdNode): boolean => node.type === "linePrefix";

  return [
    ...child.children.filter(isLinePrefix),
    {
      ...child,
      children: child.children.filter((node) => !isLinePrefix(node)),
    },
  ];
};

const toCodeLines = (children: readonly MdNode[]): CodeLine[] => {
  const lines: MdNode[][] = [[]];
  for (const child of children.flatMap(toLineChildren)) {
    lines.at(-1)?.push(child);
    if (child.type === "lineEnding") {
      lines.push([]);
    }
  }

  return lines
    // 改行で終わるコードブロックの最後の行は内容を持たないため除外
    .filter((line) => line.length > 0)
    .map((line) => {
      const prefix = line.filter(
        (child) => CODE_LINE_PREFIX_TYPES.includes(child.type),
      );
      const lineEnding = line.filter((child) => child.type === "lineEnding");
      const code = line.filter(
        (child) => !prefix.includes(child) && !lineEnding.includes(child),
      );

      return { prefix, code, lineEnding };
    });
};

const isContentLine = ({ code }: CodeLine): boolean => {
  return code.every((child) => child.type !== "codeFencedFence");
};

const toCode = (lines: readonly CodeLine[]): string => {
  return lines
    .filter(isContentLine)
    .map((line) => line.code.map(toRaw).join(""))
    .join("\n");
};

const toHighlightedLines = (
  highlightCode: HighlightCode,
  codeBlock: MdNode,
  lines: readonly CodeLine[],
  code: string,
): (StyledNode[] | undefined)[] => {
  const [languageName] = toFenceLanguageNames([codeBlock]);
  const contentLines = lines.filter(isContentLine);
  const tokenLines = languageName === undefined
    ? undefined
    : highlightCode(languageName, code);

  return lines.map((line) => {
    // フェンスの行は`indexOf`が-1を返すため、トークンの行に対応しない
    return tokenLines?.[contentLines.indexOf(line)]?.map(
      ({ content, style }) => ({ style, children: [content] }),
    );
  });
};

const toLanguageNameStyle = (
  { toLanguageColor }: Highlight,
  node: MdNode,
): NodeStyle => {
  const color = node.type === "codeFencedFenceInfo"
    ? toLanguageColor(toRaw(node))
    : undefined;

  return color === undefined ? {} : { color };
};

const toStyledNode = (
  theme: MarkdownTheme,
  highlight: Highlight,
  node: MdNode,
  ancestorTypes: readonly TokenType[],
): StyledNode[] => {
  if (node.type === "Text") {
    return [node.raw];
  }

  const childAncestorTypes = [...ancestorTypes, node.type];
  const toStyledChildren = (children: readonly MdNode[]): StyledNode[] => {
    return children.flatMap(
      (child) => {
        return toStyledNode(theme, highlight, child, childAncestorTypes);
      },
    );
  };
  const style = {
    ...toNodeStyle(theme, node, ancestorTypes),
    ...toLanguageNameStyle(highlight, node),
  };
  if (CODE_BLOCK_TYPES.includes(node.type)) {
    // 引用の記号と字下げに背景色を付けないため、行ごとに内容だけをまとめる
    const lines = toCodeLines(node.children);
    const blockCode = toCode(lines);
    const highlightedLines = toHighlightedLines(
      highlight.highlightCode,
      node,
      lines,
      blockCode,
    );

    return lines.flatMap(
      ({ prefix, code, lineEnding }, index) => [
        ...toStyledChildren(prefix),
        {
          style,
          children: highlightedLines[index] ?? toStyledChildren(code),
          codeLine: index === 0
            ? { isFirst: true, code: blockCode }
            : { isFirst: false },
        },
        ...toStyledChildren(lineEnding),
      ],
    );
  }

  const children = toStyledChildren(node.children);

  return Object.keys(style).length === 0 ? children : [{ style, children }];
};

export const toStyledNodes = (
  theme: MarkdownTheme,
  nodes: readonly MdNode[],
  highlight: Highlight,
): StyledNode[] => {
  return nodes.flatMap((node) => toStyledNode(theme, highlight, node, []));
};
