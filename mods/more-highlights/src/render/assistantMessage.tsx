import type { RenderElement } from "claude-code";

import type { CopyCode, Elements } from "./block.tsx";
import type { StyledBlock } from "./styledBlock.ts";
import type { StyledNode } from "./styledNode.ts";

import { renderBlocks } from "./block.tsx";

const FIRST_BLOCK_PREFIX = "⏺ ";
const FOLLOWING_BLOCK_PREFIX = "  ";
const SUMMARY_MARK = " · summary";
const MARGIN_TOP = 1;

const SUMMARY_NODE: StyledNode = {
  style: { dimColor: true },
  children: [SUMMARY_MARK],
};

type AssistantMessage = {
  text: string;
  isFirstOfReply: boolean;
  isSummary: boolean;
};

const toPrefix = (isFirstOfReply: boolean): string => {
  return isFirstOfReply ? FIRST_BLOCK_PREFIX : FOLLOWING_BLOCK_PREFIX;
};

const toSummarizedBlocks = (
  blocks: readonly StyledBlock[],
): readonly StyledBlock[] => {
  const lastBlock = blocks.at(-1);
  // コードの行は背景色を持つため、要約の印を別の行に表示
  if (lastBlock?.type !== "text") {
    return [...blocks, { type: "text", nodes: [SUMMARY_NODE] }];
  }

  return [
    ...blocks.slice(0, -1),
    { type: "text", nodes: [...lastBlock.nodes, SUMMARY_NODE] },
  ];
};

export const toAssistantTextWidth = (
  { isFirstOfReply }: AssistantMessage,
  columns: number,
): number => columns - toPrefix(isFirstOfReply).length;

export const countDrawnCharacters = (message: AssistantMessage): number => {
  const summaryMark = message.isSummary ? SUMMARY_MARK : "";

  return (
    toPrefix(message.isFirstOfReply).length
    + message.text.length
    + summaryMark.length
  );
};

export const renderAssistantMessage = (
  elements: Elements,
  { isFirstOfReply, isSummary }: AssistantMessage,
  blocks: readonly StyledBlock[],
  copyCode: CopyCode | undefined,
): RenderElement => {
  const { Box, Text } = elements;
  const drawnBlocks = isSummary ? toSummarizedBlocks(blocks) : blocks;

  return (
    <Box flexDirection="row" marginTop={MARGIN_TOP}>
      <Box flexShrink={0}>
        <Text>{toPrefix(isFirstOfReply)}</Text>
      </Box>
      <Box flexDirection="column" flexGrow={1}>
        {renderBlocks(elements, drawnBlocks, {}, copyCode)}
      </Box>
    </Box>
  );
};
