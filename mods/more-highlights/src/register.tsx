import type { PromptOrigin, Register } from "claude-code";

import { toCopyCode } from "./copyCode.ts";
import { createCodeHighlighter } from "./highlight/codeHighlighter.ts";
import {
  countDrawnCharacters,
  renderAssistantMessage,
  toAssistantTextWidth,
} from "./render/assistantMessage.tsx";
import {
  countUserMessageCharacters,
  renderUserMessage,
  toUserTextWidth,
} from "./render/userMessage.tsx";
import {
  createThemeLoader,
  setThemeSetting,
  THEME_SETTING_KEY,
} from "./theme/themeLoader.ts";
import { parseThemeOptions } from "./theme/themeOptions.ts";
import { toThemedBlocks, toThemedDecorations } from "./themedRender.ts";
import { hasReachedTimeLimit } from "./timeLimit.ts";

const MAX_DRAWN_CHARACTERS = 100_000;
const DRAFT_TIME_LIMIT = 50;
const COMMAND_PREFIX = "/";
const PERSON_ORIGIN_KINDS: ReadonlySet<PromptOrigin["kind"]> = new Set([
  "composer",
  "bridge",
]);

export const register: Register = (on, options) => {
  const { darkTheme, lightTheme } = parseThemeOptions(options);
  const themeLoader = createThemeLoader({ dark: darkTheme, light: lightTheme });
  const renderer = {
    themeLoader,
    prepareHighlight: createCodeHighlighter(),
  };
  let isShellMode = false;
  let hasPaintedDraft = false;

  const isDecorated = (text: string): boolean => {
    return !isShellMode && !text.startsWith(COMMAND_PREFIX);
  };

  on("config.set", { key: THEME_SETTING_KEY }, async ($, e, next) => {
    const result = await next(e);
    if (result.deny === undefined) {
      setThemeSetting(themeLoader, result.value);
      $.ui.invalidate("ui.render");
    }

    return result;
  });
  on("session.start", (_$, e, next) => next(e));
  on("prompt.submit", (_$, e, next) => next(e));
  on("ui.render", { component: "PromptHint" }, (_$, e, next) => {
    isShellMode = e.props.isShellMode === true;

    return next(e);
  });
  on("prompt.edit", async ($, e, next) => {
    const box = await next(e);
    const decorations = isDecorated(box.text)
      ? await toThemedDecorations(
        $,
        renderer,
        () => hasReachedTimeLimit(next.budget, DRAFT_TIME_LIMIT),
        box.text,
      )
      : [];
    if (hasPaintedDraft) {
      // `$.prompt.paint`の装飾は編集の後も同じ位置に残るため消去
      await $.prompt.paint({ decorations: [] });
      hasPaintedDraft = false;
    }

    return {
      ...box,
      decorations: [...(box.decorations ?? []), ...decorations],
    };
  });
  on("prompt.change", async ($, e, next) => {
    const result = await next(e);
    const { text } = await $.prompt.read();
    const decorations = isDecorated(text)
      ? await toThemedDecorations(
        $,
        renderer,
        () => hasReachedTimeLimit(next.budget, DRAFT_TIME_LIMIT),
        text,
      )
      : [];
    const { isPainted } = await $.prompt.paint({ text, decorations });
    hasPaintedDraft = isPainted;

    return result;
  });
  on("ui.render", { component: "AssistantMessage" }, async ($, e, next) => {
    const { text, isFirstOfReply, isSummary = false } = e.props;
    const message = { text, isFirstOfReply, isSummary };
    const drawnCharacters = countDrawnCharacters(message);
    if (e.surface !== "terminal" || drawnCharacters > MAX_DRAWN_CHARACTERS) {
      return next(e);
    }

    const maxExtraCharacters = MAX_DRAWN_CHARACTERS - drawnCharacters;
    const { blocks, addedLength } = await toThemedBlocks($, renderer, text, {
      // 表示幅を取得できない場合は、表示幅によらず列幅をそろえる
      maxLineWidth: toAssistantTextWidth(
        message,
        e.viewport?.columns ?? Infinity,
      ),
      maxAddedLength: maxExtraCharacters,
    });

    return renderAssistantMessage(
      $.ui.resolve(e),
      message,
      blocks,
      toCopyCode($, e.viewport, maxExtraCharacters - addedLength, blocks),
    );
  });
  on("ui.render", { component: "UserMessage" }, async ($, e, next) => {
    const { text, origin } = e.props;
    const drawnCharacters = countUserMessageCharacters(text);
    if (
      e.surface !== "terminal"
      || !PERSON_ORIGIN_KINDS.has(origin.kind)
      || drawnCharacters > MAX_DRAWN_CHARACTERS
    ) {
      return next(e);
    }

    const maxExtraCharacters = MAX_DRAWN_CHARACTERS - drawnCharacters;
    const { blocks, addedLength } = await toThemedBlocks($, renderer, text, {
      // 表示幅を取得できない場合は、表示幅によらず列幅をそろえる
      maxLineWidth: toUserTextWidth(e.viewport?.columns ?? Infinity),
      maxAddedLength: maxExtraCharacters,
    });

    return renderUserMessage(
      $.ui.resolve(e),
      blocks,
      toCopyCode($, e.viewport, maxExtraCharacters - addedLength, blocks),
    );
  });
};
