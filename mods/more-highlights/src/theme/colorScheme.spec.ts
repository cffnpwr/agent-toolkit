import { describe, expect, test } from "bun:test";

import type { ColorScheme } from "./colorScheme.ts";

import { toColorScheme } from "./colorScheme.ts";

type ColorSchemeCase = {
  title: string;
  themeSetting: unknown;
  terminalColorScheme: ColorScheme | undefined;
  colorScheme: ColorScheme;
};

describe("toColorScheme", () => {
  test.each<ColorSchemeCase>([
    {
      title: "テーマ設定がdarkで端末が明るい配色のとき暗い配色になる",
      themeSetting: "dark",
      terminalColorScheme: "light",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がdark-daltonizedのとき暗い配色になる",
      themeSetting: "dark-daltonized",
      terminalColorScheme: undefined,
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がdark-ansiのとき暗い配色になる",
      themeSetting: "dark-ansi",
      terminalColorScheme: undefined,
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がlightで端末が暗い配色のとき明るい配色になる",
      themeSetting: "light",
      terminalColorScheme: "dark",
      colorScheme: "light",
    },
    {
      title: "テーマ設定がlight-daltonizedのとき明るい配色になる",
      themeSetting: "light-daltonized",
      terminalColorScheme: undefined,
      colorScheme: "light",
    },
    {
      title: "テーマ設定がlight-ansiのとき明るい配色になる",
      themeSetting: "light-ansi",
      terminalColorScheme: undefined,
      colorScheme: "light",
    },
    {
      title: "テーマ設定がautoで端末が明るい配色のとき明るい配色になる",
      themeSetting: "auto",
      terminalColorScheme: "light",
      colorScheme: "light",
    },
    {
      title: "テーマ設定がautoで端末が暗い配色のとき暗い配色になる",
      themeSetting: "auto",
      terminalColorScheme: "dark",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定がautoで端末の配色を取得できていないとき暗い配色になる",
      themeSetting: "auto",
      terminalColorScheme: undefined,
      colorScheme: "dark",
    },
    {
      title: "テーマ設定の行がないとき暗い配色になる",
      themeSetting: undefined,
      terminalColorScheme: "light",
      colorScheme: "dark",
    },
    {
      title: "テーマ設定が文字列でないとき暗い配色になる",
      themeSetting: ["light"],
      terminalColorScheme: "light",
      colorScheme: "dark",
    },
  ])("[positive] $title", ({
    themeSetting,
    terminalColorScheme,
    colorScheme,
  }) => {
    const result = toColorScheme(themeSetting, terminalColorScheme);

    expect(result).toBe(colorScheme);
  });
});
