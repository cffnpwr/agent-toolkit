const LIGHT_THEME_SETTING_PREFIX = "light";

export type ColorScheme = "dark" | "light";

export const toColorScheme = (themeSetting: unknown): ColorScheme => {
  return (
    typeof themeSetting === "string"
    && themeSetting.startsWith(LIGHT_THEME_SETTING_PREFIX)
  )
    ? "light"
    : "dark";
};
