import type { EngineInterface } from "claude-code";

import type { PrepareHighlight } from "./highlight/codeHighlighter.ts";
import type { StyledBlock } from "./render/styledBlock.ts";
import type { ThemeLoader } from "./theme/themeLoader.ts";

import { readDataFile } from "./dataFile.ts";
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
): Promise<readonly StyledBlock[]> => {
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
  );
};
