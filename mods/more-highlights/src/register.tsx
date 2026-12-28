import type { PromptOrigin, Register } from "claude-code";

import {
  countDrawnCharacters,
  renderAssistantMessage,
} from "./render/assistantMessage.tsx";
import { toMessageBlocks } from "./render/messageBlocks.ts";
import {
  countUserMessageCharacters,
  renderUserMessage,
} from "./render/userMessage.tsx";
import {
  createThemeLoader,
  loadCurrentTheme,
  setThemeSetting,
  THEME_SETTING_KEY,
} from "./theme/themeLoader.ts";
import { parseThemeOptions } from "./theme/themeOptions.ts";

const MAX_DRAWN_CHARACTERS = 100_000;
const PERSON_ORIGIN_KINDS: ReadonlySet<PromptOrigin["kind"]> = new Set([
  "composer",
  "bridge",
]);

export const register: Register = (on, options) => {
  const { darkTheme, lightTheme } = parseThemeOptions(options);
  const themeLoader = createThemeLoader({ dark: darkTheme, light: lightTheme });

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
  on("prompt.edit", (_$, e, next) => next(e));
  on("ui.render", { component: "AssistantMessage" }, async ($, e, next) => {
    const { text, isFirstOfReply, isSummary = false } = e.props;
    const message = { text, isFirstOfReply, isSummary };
    if (
      e.surface !== "terminal"
      || countDrawnCharacters(message) > MAX_DRAWN_CHARACTERS
    ) {
      return next(e);
    }

    return renderAssistantMessage(
      $.ui.resolve(e),
      message,
      toMessageBlocks(await loadCurrentTheme($, themeLoader), text),
    );
  });
  on("ui.render", { component: "UserMessage" }, async ($, e, next) => {
    const { text, origin } = e.props;
    if (
      e.surface !== "terminal"
      || !PERSON_ORIGIN_KINDS.has(origin.kind)
      || countUserMessageCharacters(text) > MAX_DRAWN_CHARACTERS
    ) {
      return next(e);
    }

    return renderUserMessage(
      $.ui.resolve(e),
      toMessageBlocks(await loadCurrentTheme($, themeLoader), text),
    );
  });
};
