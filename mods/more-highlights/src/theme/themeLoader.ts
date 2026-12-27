import type { EngineInterface } from "claude-code";
import type { ThemeRegistration } from "shiki/core";

import type { MarkdownTheme } from "./markdownTheme.ts";

import { toMarkdownTheme } from "./markdownTheme.ts";

const THEME_ID = "github-dark";

let loadedTheme: Promise<MarkdownTheme> | undefined;

const loadTheme = async ($: EngineInterface): Promise<MarkdownTheme> => {
  const theme = await $.fs.read(`${$.plugin.root}/themes/${THEME_ID}.json`);

  return toMarkdownTheme(JSON.parse(theme) as ThemeRegistration);
};

export const loadCurrentTheme = (
  $: EngineInterface,
): Promise<MarkdownTheme> => {
  loadedTheme ??= loadTheme($);

  return loadedTheme;
};
