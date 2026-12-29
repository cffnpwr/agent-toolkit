import type { EngineInterface } from "claude-code";

import type { PrepareHighlight } from "./highlight/codeHighlighter.ts";
import type { TableLimit } from "./markdown/table/tableAlignment.ts";
import type { DraftDecoration } from "./render/draftDecoration.ts";
import type { MessageBlocks } from "./render/messageBlocks.ts";
import type { ThemeLoader } from "./theme/themeLoader.ts";

import { readDataFile } from "./dataFile.ts";
import { decorateDraft } from "./render/draftDecoration.ts";
import { toMessageBlocks } from "./render/messageBlocks.ts";
import { loadCurrentTheme } from "./theme/themeLoader.ts";

type ThemedRenderer = {
  themeLoader: ThemeLoader;
  prepareHighlight: PrepareHighlight;
};

export const toThemedBlocks = async (
  $: EngineInterface,
  { themeLoader, prepareHighlight }: ThemedRenderer,
  text: string,
  tableLimit: TableLimit,
): Promise<MessageBlocks> => {
  const theme = await loadCurrentTheme($, themeLoader);

  return toMessageBlocks(
    theme.markdownTheme,
    (languageNames) => {
      return prepareHighlight(
        (fileName) => readDataFile($, fileName),
        theme,
        languageNames,
      );
    },
    text,
    tableLimit,
  );
};

export const toThemedDecorations = async (
  $: EngineInterface,
  { themeLoader, prepareHighlight }: ThemedRenderer,
  isExpired: () => boolean,
  text: string,
): Promise<DraftDecoration[]> => {
  const theme = await loadCurrentTheme($, themeLoader);

  return decorateDraft(
    theme.markdownTheme,
    (languageNames) => {
      return prepareHighlight(
        (fileName) => readDataFile($, fileName),
        theme,
        languageNames,
      );
    },
    isExpired,
    text,
  );
};
