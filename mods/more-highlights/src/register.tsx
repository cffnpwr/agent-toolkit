import type { Register } from "claude-code";

export const register: Register = (on) => {
  on("session.start", (_$, e, next) => next(e));
  on("prompt.submit", (_$, e, next) => next(e));
  on("prompt.edit", (_$, e, next) => next(e));
  on("ui.render", { component: "AssistantMessage" }, (_$, e, next) => next(e));
  on("ui.render", { component: "UserMessage" }, (_$, e, next) => next(e));
};
