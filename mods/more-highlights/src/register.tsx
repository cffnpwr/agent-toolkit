import type { Register } from "claude-code";

import { parseMarkdown } from "./markdown/parse.ts";
import { memoize } from "./memoize.ts";
import {
  countDrawnCharacters,
  renderAssistantMessage,
} from "./render/assistantMessage.tsx";
import { toStyledNodes } from "./render/styledNode.ts";
import { loadCurrentTheme } from "./theme/themeLoader.ts";

const MAX_DRAWN_CHARACTERS = 100_000;
const PARSED_TEXT_LIMIT = 64;

const parseMarkdownOnce = memoize(parseMarkdown, PARSED_TEXT_LIMIT);

export const register: Register = (on) => {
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
      toStyledNodes(await loadCurrentTheme($), parseMarkdownOnce(text)),
    );
  });
  on("ui.render", { component: "UserMessage" }, (_$, e, next) => next(e));
};
