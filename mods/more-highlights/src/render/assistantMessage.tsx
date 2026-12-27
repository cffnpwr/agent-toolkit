import type { ElementTable, RenderElement, RenderNode } from "claude-code";

import type { StyledNode } from "./styledNode.ts";

const FIRST_BLOCK_PREFIX = "⏺ ";
const FOLLOWING_BLOCK_PREFIX = "  ";
const SUMMARY_MARK = " · summary";

type Elements = Pick<ElementTable<"terminal">, "Box" | "Text">;

type AssistantMessage = {
  text: string;
  isFirstOfReply: boolean;
  isSummary: boolean;
};

const toPrefix = (isFirstOfReply: boolean): string => {
  return isFirstOfReply ? FIRST_BLOCK_PREFIX : FOLLOWING_BLOCK_PREFIX;
};

const renderNode = (Text: Elements["Text"], node: StyledNode): RenderNode => {
  if (typeof node === "string") {
    return node;
  }

  return (
    <Text {...node.style}>
      {node.children.map((child) => renderNode(Text, child))}
    </Text>
  );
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
  nodes: readonly StyledNode[],
): RenderElement => (
  <Box flexDirection="row">
    <Box flexShrink={0}>
      <Text>{toPrefix(isFirstOfReply)}</Text>
    </Box>
    <Text>
      {nodes.map((node) => renderNode(Text, node))}
      {isSummary && <Text dimColor>{SUMMARY_MARK}</Text>}
    </Text>
  </Box>
);
