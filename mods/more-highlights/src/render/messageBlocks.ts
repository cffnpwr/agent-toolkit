import type { HighlightCode } from "../highlight/codeHighlighter.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { StyledBlock } from "./styledBlock.ts";

import { parseMarkdown, toFenceLanguageNames } from "../markdown/parse.ts";
import { memoize } from "../memoize.ts";

import { toStyledBlocks } from "./styledBlock.ts";
import { toStyledNodes } from "./styledNode.ts";

const PARSED_TEXT_LIMIT = 64;

type LoadHighlight = (
  languageNames: readonly string[],
) => Promise<HighlightCode>;

const parseMarkdownOnce = memoize(parseMarkdown, PARSED_TEXT_LIMIT);

export const toMessageBlocks = async (
  theme: MarkdownTheme,
  loadHighlight: LoadHighlight,
  text: string,
): Promise<readonly StyledBlock[]> => {
  const nodes = parseMarkdownOnce(text);
  const highlightCode = await loadHighlight(toFenceLanguageNames(nodes));

  return toStyledBlocks(toStyledNodes(theme, nodes, highlightCode));
};
