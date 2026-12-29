import type { Highlight } from "../highlight/codeHighlighter.ts";
import type { TableLimit } from "../markdown/table/tableAlignment.ts";
import type { MarkdownTheme } from "../theme/markdownTheme.ts";

import type { StyledBlock } from "./styledBlock.ts";

import { parseMarkdown, toFenceLanguageNames } from "../markdown/parse.ts";
import { alignTables } from "../markdown/table/tableAlignment.ts";
import { memoize } from "../memoize.ts";

import { toStyledBlocks } from "./styledBlock.ts";
import { toStyledNodes } from "./styledNode.ts";

const PARSED_TEXT_LIMIT = 64;

type LoadHighlight = (languageNames: readonly string[]) => Promise<Highlight>;

export type MessageBlocks = {
  blocks: readonly StyledBlock[];
  addedLength: number;
};

const parseMarkdownOnce = memoize(parseMarkdown, PARSED_TEXT_LIMIT);

export const toMessageBlocks = async (
  theme: MarkdownTheme,
  loadHighlight: LoadHighlight,
  text: string,
  tableLimit: TableLimit,
): Promise<MessageBlocks> => {
  const nodes = parseMarkdownOnce(text);
  const highlight = await loadHighlight(toFenceLanguageNames(nodes));
  const tables = alignTables(nodes, tableLimit);
  const blocks = toStyledBlocks(
    toStyledNodes(theme, tables.nodes, highlight),
  );

  return { blocks, addedLength: tables.addedLength };
};
