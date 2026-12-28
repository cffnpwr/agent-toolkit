import type { TokenType } from "micromark-util-types";

import type { MdNode } from "../markdown/parse.ts";
import type {
  MarkdownTheme,
  StyleName,
  TextStyle,
} from "../theme/markdownTheme.ts";

const SETEXT_HEADING_LEVEL_1_MARK = "=";

const CONTAINER_TYPES: readonly TokenType[] = [
  "blockQuote",
  "listOrdered",
  "listUnordered",
];

// 背景色を付けるノードの種類
const BACKGROUND_TYPES: readonly TokenType[] = [
  "codeText",
  "codeFenced",
  "codeIndented",
];

const HEADING_STYLE_NAMES: readonly StyleName[] = [
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "heading5",
  "heading6",
];

const STYLE_NAMES_BY_TYPE: Partial<Record<TokenType, StyleName>> = {
  strong: "strong",
  emphasis: "emphasis",
  strikethrough: "strikethrough",
  codeText: "inlineCode",
  codeFenced: "fencedCode",
  codeFencedFenceInfo: "fenceInfo",
  codeIndented: "indentedCode",
  characterEscape: "escape",
  characterReference: "escape",
  labelText: "linkText",
  resourceDestination: "linkUrl",
  resourceTitleString: "linkTitle",
  referenceString: "referenceLabel",
  definitionLabelString: "referenceLabel",
  definitionDestination: "definitionUrl",
  definitionTitleString: "linkTitle",
  gfmFootnoteCallString: "referenceLabel",
  gfmFootnoteDefinitionLabelString: "referenceLabel",
  autolinkProtocol: "autolink",
  autolinkEmail: "autolink",
  literalAutolink: "autolink",
  blockQuote: "quote",
  listOrdered: "list",
  listUnordered: "list",
  listItemMarker: "listMarker",
  listItemValue: "listMarker",
  taskListCheck: "listMarker",
  thematicBreak: "thematicBreak",
  paragraph: "paragraph",
};

const IMAGE_STYLE_NAMES_BY_TYPE: Partial<Record<TokenType, StyleName>> = {
  labelText: "imageText",
  resourceDestination: "imageUrl",
};

const TYPEFACE_STYLES_BY_TYPE: Partial<Record<TokenType, NodeStyle>> = {
  strong: { weight: "bold" },
  emphasis: { italic: true },
  strikethrough: { strikethrough: true },
  strongSequence: { dimColor: true },
  emphasisSequence: { dimColor: true },
  strikethroughSequence: { dimColor: true },
  codeTextSequence: { dimColor: true },
  labelMarker: { dimColor: true },
  labelImageMarker: { dimColor: true },
  resourceMarker: { dimColor: true },
  resourceTitleMarker: { dimColor: true },
  referenceMarker: { dimColor: true },
  autolinkMarker: { dimColor: true },
  blockQuoteMarker: { dimColor: true },
  codeFencedFenceSequence: { dimColor: true },
  tableCellDivider: { dimColor: true },
  tableDelimiterMarker: { dimColor: true },
  tableDelimiterFiller: { dimColor: true },
  definitionLabelMarker: { dimColor: true },
  definitionMarker: { dimColor: true },
  definitionTitleMarker: { dimColor: true },
  gfmFootnoteCallLabelMarker: { dimColor: true },
  gfmFootnoteCallMarker: { dimColor: true },
  gfmFootnoteDefinitionLabelMarker: { dimColor: true },
  gfmFootnoteDefinitionMarker: { dimColor: true },
};

type TokenNode = Exclude<MdNode, { type: "Text"; }>;

export type NodeStyle = TextStyle & {
  dimColor?: true;
  backgroundColor?: string;
};

const toRaw = (node: MdNode): string => {
  return node.type === "Text" ? node.raw : node.children.map(toRaw).join("");
};

const toHeadingLevel = (heading: TokenNode): number => {
  const raw = toRaw(heading);
  if (heading.type === "setextHeading") {
    return raw.trimEnd().endsWith(SETEXT_HEADING_LEVEL_1_MARK) ? 1 : 2;
  }

  return raw.length - raw.replace(/^#+/, "").length;
};

const toStyleName = (
  node: TokenNode,
  ancestorTypes: readonly TokenType[],
): StyleName | undefined => {
  if (node.type === "atxHeading" || node.type === "setextHeading") {
    return HEADING_STYLE_NAMES[toHeadingLevel(node) - 1];
  }
  // 段落の色が引用・リストの色を上書きするため、引用・リストの中では段落のスタイルの適用を省略
  if (
    node.type === "paragraph"
    && CONTAINER_TYPES.some((type) => ancestorTypes.includes(type))
  ) {
    return undefined;
  }

  const imageStyleName = ancestorTypes.includes("image")
    ? IMAGE_STYLE_NAMES_BY_TYPE[node.type]
    : undefined;

  return imageStyleName ?? STYLE_NAMES_BY_TYPE[node.type];
};

export const toNodeStyle = (
  theme: MarkdownTheme,
  node: TokenNode,
  ancestorTypes: readonly TokenType[],
): NodeStyle => {
  const styleName = toStyleName(node, ancestorTypes);
  const style = {
    ...(styleName !== undefined && theme.styles[styleName]),
    ...TYPEFACE_STYLES_BY_TYPE[node.type],
  };
  if (!BACKGROUND_TYPES.includes(node.type)) {
    return style;
  }

  return {
    ...style,
    // 端末の既定の文字色は背景色の上で読めない場合があるため、文字色を常に指定
    color: style.color ?? theme.foreground,
    backgroundColor: theme.background,
  };
};
