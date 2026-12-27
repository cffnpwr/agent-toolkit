import type {
  ElementTable,
  RenderElement,
  RenderNode,
  TextProps,
} from "claude-code";
import type { TokenType } from "micromark-util-types";

import type { MdNode } from "../markdown/parse.ts";

const FIRST_BLOCK_PREFIX = "⏺ ";
const FOLLOWING_BLOCK_PREFIX = "  ";
const SUMMARY_MARK = " · summary";

const TEXT_PROPS_BY_TYPE: Partial<Record<TokenType, TextProps>> = {
  atxHeading: { weight: "bold" },
  setextHeading: { weight: "bold" },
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

type Elements = Pick<ElementTable<"terminal">, "Box" | "Text">;

type AssistantMessage = {
  text: string;
  isFirstOfReply: boolean;
  isSummary: boolean;
};

const toPrefix = (isFirstOfReply: boolean): string => {
  return isFirstOfReply ? FIRST_BLOCK_PREFIX : FOLLOWING_BLOCK_PREFIX;
};

const renderNode = (Text: Elements["Text"], node: MdNode): RenderNode[] => {
  if (node.type === "Text") {
    return [node.raw];
  }

  const children = node.children.flatMap((child) => renderNode(Text, child));
  const props = TEXT_PROPS_BY_TYPE[node.type];

  return props === undefined ? children : [<Text {...props}>{children}</Text>];
};

export const countDrawnCharacters = (message: AssistantMessage): number => {
  const summaryMark = message.isSummary ? SUMMARY_MARK : "";

  return (
    toPrefix(message.isFirstOfReply).length
    + message.text.length
    + summaryMark.length
  );
};

export const renderAssistantMessage = (
  { Box, Text }: Elements,
  { isFirstOfReply, isSummary }: AssistantMessage,
  nodes: readonly MdNode[],
): RenderElement => (
  <Box flexDirection="row">
    <Box flexShrink={0}>
      <Text>{toPrefix(isFirstOfReply)}</Text>
    </Box>
    <Text>
      {nodes.flatMap((node) => renderNode(Text, node))}
      {isSummary && <Text dimColor>{SUMMARY_MARK}</Text>}
    </Text>
  </Box>
);
