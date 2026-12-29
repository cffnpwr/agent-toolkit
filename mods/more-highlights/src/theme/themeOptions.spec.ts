import { describe, expect, test } from "bun:test";

import { ValiError } from "valibot";

import { parseThemeOptions } from "./themeOptions.ts";

type InvalidOptionsCase = {
  title: string;
  options: unknown;
};

describe("parseThemeOptions", () => {
  test("[positive] 設定値が明暗のテーマと他の項目を持つとき明暗のテーマだけを返す", () => {
    const options = {
      darkTheme: "first-dark",
      lightTheme: "first-light",
      other: true,
    };

    const result = parseThemeOptions(options);

    expect(result).toEqual({
      darkTheme: "first-dark",
      lightTheme: "first-light",
    });
  });

  test.each<InvalidOptionsCase>([
    {
      title: "設定値に暗いテーマがないとき検証のエラーになる",
      options: { lightTheme: "first-light" },
    },
    {
      title: "設定値に明るいテーマがないとき検証のエラーになる",
      options: { darkTheme: "first-dark" },
    },
    {
      title: "暗いテーマが文字列でないとき検証のエラーになる",
      options: { darkTheme: 1, lightTheme: "first-light" },
    },
    {
      title: "明るいテーマが文字列でないとき検証のエラーになる",
      options: { darkTheme: "first-dark", lightTheme: ["first-light"] },
    },
  ])("[negative] $title", ({ options }) => {
    const parse = (): unknown => parseThemeOptions(options);

    expect(parse).toThrow(ValiError);
  });
});
