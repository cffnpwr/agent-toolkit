import type { EngineInterface } from "claude-code";
import type { ThemeRegistration } from "shiki/core";

import type { ColorScheme } from "./colorScheme.ts";
import type { MarkdownTheme } from "./markdownTheme.ts";
import type { TerminalReader } from "./terminalColorScheme.ts";

import { readDataFile } from "../dataFile.ts";

import { AUTO_THEME_SETTING, toColorScheme } from "./colorScheme.ts";
import { toMarkdownTheme } from "./markdownTheme.ts";
import {
  createTerminalReader,
  queryTerminalColorScheme,
} from "./terminalColorScheme.ts";

export const THEME_SETTING_KEY = "theme";

export type ThemeLoader = {
  themeIds: Readonly<Record<ColorScheme, string>>;
  themes: Map<string, Promise<Theme>>;
  terminal: TerminalReader;
  themeSetting: Promise<unknown> | undefined;
};

export type Theme = {
  id: string;
  registration: ThemeRegistration;
  markdownTheme: MarkdownTheme;
};

const loadTheme = async (
  $: EngineInterface,
  themeId: string,
): Promise<Theme> => {
  const theme = await readDataFile($, `themes/${themeId}.json`);
  const registration = JSON.parse(theme) as ThemeRegistration;

  return {
    id: themeId,
    registration,
    markdownTheme: toMarkdownTheme(registration),
  };
};

const readThemeSetting = async ($: EngineInterface): Promise<unknown> => {
  const rows = await $.config.list();

  return rows.find((row) => row.key === THEME_SETTING_KEY)?.value;
};

const readThemeSettingOnce = (
  $: EngineInterface,
  loader: ThemeLoader,
): Promise<unknown> => {
  loader.themeSetting ??= readThemeSetting($);

  return loader.themeSetting;
};

export const createThemeLoader = (
  themeIds: Readonly<Record<ColorScheme, string>>,
): ThemeLoader => {
  return {
    themeIds,
    themes: new Map(),
    terminal: createTerminalReader(),
    themeSetting: undefined,
  };
};

export const loadCurrentTheme = async (
  $: EngineInterface,
  loader: ThemeLoader,
): Promise<Theme> => {
  const colorScheme = toColorScheme(
    await readThemeSettingOnce($, loader),
    await loader.terminal.read(),
  );
  const themeId = loader.themeIds[colorScheme];
  const theme = loader.themes.get(themeId) ?? loadTheme($, themeId);
  loader.themes.set(themeId, theme);

  return theme;
};

export const setThemeSetting = (
  loader: ThemeLoader,
  themeSetting: unknown,
): void => {
  loader.themeSetting = Promise.resolve(themeSetting);
};

export const refreshColorScheme = async (
  $: EngineInterface,
  loader: ThemeLoader,
): Promise<boolean> => {
  const themeSetting = await readThemeSettingOnce($, loader);

  return (
    themeSetting === AUTO_THEME_SETTING
    && loader.terminal.refresh(() => queryTerminalColorScheme($))
  );
};
