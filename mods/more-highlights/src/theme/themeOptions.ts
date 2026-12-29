import type { InferOutput } from "valibot";

import { object, parse, string } from "valibot";

const THEME_OPTIONS_SCHEMA = object({
  darkTheme: string(),
  lightTheme: string(),
});

export type ThemeOptions = InferOutput<typeof THEME_OPTIONS_SCHEMA>;

export const parseThemeOptions = (options: unknown): ThemeOptions => {
  return parse(THEME_OPTIONS_SCHEMA, options);
};
