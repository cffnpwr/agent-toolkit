import type { RenderElement } from "claude-code";

import type { TextStyle } from "../theme/markdownTheme.ts";

import type { Elements } from "./block.tsx";
import type { StyledBlock } from "./styledBlock.ts";

import { renderBlock } from "./block.tsx";

const PREFIX = "❯ ";
const BACKGROUND_COLOR = "userMessageBackground";
const MARGIN_TOP = 1;
const PADDING_RIGHT = 1;
const TEXT_STYLE: TextStyle = { color: "text" };

export const countUserMessageCharacters = (text: string): number => {
  return PREFIX.length + text.length;
};

export const renderUserMessage = (
  elements: Elements,
  blocks: readonly StyledBlock[],
): RenderElement => {
  const { Box, Text } = elements;

  return (
    <Box
      backgroundColor={BACKGROUND_COLOR}
      flexDirection="row"
      marginTop={MARGIN_TOP}
      paddingRight={PADDING_RIGHT}
    >
      <Box flexShrink={0}>
        <Text dimColor>{PREFIX}</Text>
      </Box>
      <Box flexDirection="column" flexGrow={1}>
        {blocks.map((block) => renderBlock(elements, block, TEXT_STYLE))}
      </Box>
    </Box>
  );
};
