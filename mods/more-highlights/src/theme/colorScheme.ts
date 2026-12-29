const LIGHT_THEME_SETTING_PREFIX = "light";
const DEFAULT_COLOR_SCHEME = "dark";

export const AUTO_THEME_SETTING = "auto";

export type ColorScheme = "dark" | "light";

export const toColorScheme = (
  themeSetting: unknown,
  terminalColorScheme: ColorScheme | undefined,
): ColorScheme => {
  if (themeSetting === AUTO_THEME_SETTING) {
    return terminalColorScheme ?? DEFAULT_COLOR_SCHEME;
  }

  return (
    typeof themeSetting === "string"
    && themeSetting.startsWith(LIGHT_THEME_SETTING_PREFIX)
  )
    ? "light"
    : DEFAULT_COLOR_SCHEME;
};
