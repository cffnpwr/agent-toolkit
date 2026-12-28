import type {
  EngineInterface,
  RenderViewport,
  UiCopyResult,
} from "claude-code";

import type { CopyCode } from "./render/block.tsx";
import type { StyledBlock } from "./render/styledBlock.ts";

import { countCopyButtonCharacters } from "./render/block.tsx";

const COPIED_TEXT = "Copied the code block";
const FAILURE_TEXTS: Record<FailureReason, string> = {
  "no-surface": "The code block was not copied: no surface is attached",
  "no-clipboard":
    "The code block was not copied: nothing was written to a clipboard",
  unanswered:
    "The copy of the code block is unconfirmed: the surface did not answer",
  refused: "The code block was not copied: a hook refused the copy",
};

type FailureReason = Extract<UiCopyResult, { isCopied: false; }>["reason"];

const toCopyToastText = (result: UiCopyResult): string => {
  return result.isCopied ? COPIED_TEXT : FAILURE_TEXTS[result.reason];
};

export const toCopyCode = (
  $: EngineInterface,
  viewport: RenderViewport | undefined,
  maxButtonCharacters: number,
  blocks: readonly StyledBlock[],
): CopyCode | undefined => {
  if (
    viewport?.isFullscreen !== true
    || countCopyButtonCharacters(blocks) > maxButtonCharacters
  ) {
    return undefined;
  }

  return async (code, surface) => {
    const result = await $.ui.copy({ text: code, surface });
    $.ui.toast(toCopyToastText(result));
  };
};
