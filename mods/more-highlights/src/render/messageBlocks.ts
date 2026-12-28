import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { StyledBlock } from "./styledBlock.ts";

import { parseMarkdown } from "../markdown/parse.ts";
import { memoize } from "../memoize.ts";

import { toStyledBlocks } from "./styledBlock.ts";
import { toStyledNodes } from "./styledNode.ts";

const PARSED_TEXT_LIMIT = 64;

const parseMarkdownOnce = memoize(parseMarkdown, PARSED_TEXT_LIMIT);

export const toMessageBlocks = (
  theme: MarkdownTheme,
  text: string,
): readonly StyledBlock[] => {
  return toStyledBlocks(toStyledNodes(theme, parseMarkdownOnce(text)));
};
