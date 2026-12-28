import type { EngineInterface } from "claude-code";
import type { ThemeRegistration } from "shiki/core";

import type { ColorScheme } from "./colorScheme.ts";
import type { MarkdownTheme } from "./markdownTheme.ts";

import { toColorScheme } from "./colorScheme.ts";
import { toMarkdownTheme } from "./markdownTheme.ts";

export const THEME_SETTING_KEY = "theme";

type ThemeLoader = {
  themeIds: Readonly<Record<ColorScheme, string>>;
  themes: Map<string, Promise<MarkdownTheme>>;
  colorScheme: Promise<ColorScheme> | undefined;
};

const loadTheme = async (
  $: EngineInterface,
  themeId: string,
): Promise<MarkdownTheme> => {
  const theme = await $.fs.read(`${$.plugin.root}/themes/${themeId}.json`);

  return toMarkdownTheme(JSON.parse(theme) as ThemeRegistration);
};

const readColorScheme = async ($: EngineInterface): Promise<ColorScheme> => {
  const rows = await $.config.list();

  return toColorScheme(
    rows.find((row) => row.key === THEME_SETTING_KEY)?.value,
  );
};

export const createThemeLoader = (
  themeIds: Readonly<Record<ColorScheme, string>>,
): ThemeLoader => {
  return { themeIds, themes: new Map(), colorScheme: undefined };
};

export const loadCurrentTheme = async (
  $: EngineInterface,
  loader: ThemeLoader,
): Promise<MarkdownTheme> => {
  loader.colorScheme ??= readColorScheme($);
  const themeId = loader.themeIds[await loader.colorScheme];
  const theme = loader.themes.get(themeId) ?? loadTheme($, themeId);
  loader.themes.set(themeId, theme);

  return theme;
};

export const setThemeSetting = (
  loader: ThemeLoader,
  themeSetting: unknown,
): void => {
  loader.colorScheme = Promise.resolve(toColorScheme(themeSetting));
};
