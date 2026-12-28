import { describe, expect, test } from "bun:test";

import type { ColorScheme } from "./colorScheme.ts";

import { toColorScheme } from "./colorScheme.ts";

type ColorSchemeCase = {
  title: string;
  themeSetting: unknown;
  colorScheme: ColorScheme;
};

describe("toColorScheme", () => {
  test.each<ColorSchemeCase>([
    {
      title: "テーマ設定がdarkのとき暗い配色になる",
      themeSetting: "dark",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がdark-daltonizedのとき暗い配色になる",
      themeSetting: "dark-daltonized",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がdark-ansiのとき暗い配色になる",
      themeSetting: "dark-ansi",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がlightのとき明るい配色になる",
      themeSetting: "light",
      colorScheme: "light",
    },
    {
      title: "テーマ設定がlight-daltonizedのとき明るい配色になる",
      themeSetting: "light-daltonized",
      colorScheme: "light",
    },
    {
      title: "テーマ設定がlight-ansiのとき明るい配色になる",
      themeSetting: "light-ansi",
      colorScheme: "light",
    },
    {
      title: "テーマ設定がautoのとき暗い配色になる",
      themeSetting: "auto",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定の行がないとき暗い配色になる",
      themeSetting: undefined,
      colorScheme: "dark",
    },
    {
      title: "テーマ設定が文字列でないとき暗い配色になる",
      themeSetting: ["light"],
      colorScheme: "dark",
    },
  ])("[positive] $title", ({ themeSetting, colorScheme }) => {
    const result = toColorScheme(themeSetting);

    expect(result).toBe(colorScheme);
  });
});
