import { describe, expect, test } from "bun:test";

import type { ColorScheme } from "./colorScheme.ts";

import { toTerminalColorScheme } from "./terminalReply.ts";

type ReplyCase = {
  title: string;
  reply: string;
  colorScheme: ColorScheme | undefined;
};

describe("toTerminalColorScheme", () => {
  test.each<ReplyCase>([
    {
      title: "応答がSTで終わる4桁のrgbの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:efef/f1f1/f5f5\u001B\\\u001B[?62;22c",
      colorScheme: "light",
    },
    {
      title: "応答がBELで終わる4桁のrgbの暗い色のとき暗い配色になる",
      reply: "\u001B]11;rgb:2424/2929/2e2e\u0007\u001B[?1;2c",
      colorScheme: "dark",
    },
    {
      title: "応答がPrimary DAの応答を含まない明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:eeee/eeee/eeee\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が1桁のrgbの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:e/e/e\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が1桁のrgbの暗い色のとき暗い配色になる",
      reply: "\u001B]11;rgb:7/7/7\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が1桁のrgbで輝度50%を上回る灰色のとき明るい配色になる",
      reply: "\u001B]11;rgb:8/8/8\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が2桁のrgbの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:cc/cc/cc\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が2桁のrgbの暗い色のとき暗い配色になる",
      reply: "\u001B]11;rgb:7f/7f/7f\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が3桁のrgbの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:888/888/888\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が3桁のrgbの暗い色のとき暗い配色になる",
      reply: "\u001B]11;rgb:777/777/777\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が大文字の16進数のrgbの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgb:EEEE/EEEE/EEEE\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答がrgbaの明るい色のとき明るい配色になる",
      reply: "\u001B]11;rgba:eeee/eeee/eeee/0000\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答がrgbaの暗い色のとき不透明度に関係なく暗い配色になる",
      reply: "\u001B]11;rgba:1111/1111/1111/ffff\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が輝度50%を下回る灰色のとき暗い配色になる",
      reply: "\u001B]11;rgb:7f7f/7f7f/7f7f\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が輝度50%を上回る灰色のとき明るい配色になる",
      reply: "\u001B]11;rgb:8080/8080/8080\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が緑だけで輝度50%を下回る色のとき暗い配色になる",
      reply: "\u001B]11;rgb:0000/b0b0/0000\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が緑だけで輝度50%を上回る色のとき明るい配色になる",
      reply: "\u001B]11;rgb:0000/b4b4/0000\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が赤と青が最大で緑が0の色のとき暗い配色になる",
      reply: "\u001B]11;rgb:ffff/0000/ffff\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が青を加えると輝度50%を上回る色のとき明るい配色になる",
      reply: "\u001B]11;rgb:7f7f/7f7f/ffff\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が青が0で輝度50%を下回る色のとき暗い配色になる",
      reply: "\u001B]11;rgb:8080/8080/0000\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が6桁の#の明るい色のとき明るい配色になる",
      reply: "\u001B]11;#ff6800\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が6桁の#の暗い色のとき暗い配色になる",
      reply: "\u001B]11;#ff00ff\u0007",
      colorScheme: "dark",
    },
    {
      title: "応答が6桁の#で緑だけが最大の色のとき明るい配色になる",
      reply: "\u001B]11;#00ff00\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が6桁の#で青を加えると輝度50%を上回る色のとき明るい配色になる",
      reply: "\u001B]11;#7f7fff\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が6桁の#で青が0で輝度50%を下回る色のとき暗い配色になる",
      reply: "\u001B]11;#808000\u001B\\",
      colorScheme: "dark",
    },
    {
      title: "応答が大文字の16進数の#の明るい色のとき明るい配色になる",
      reply: "\u001B]11;#EEEEEE\u001B\\",
      colorScheme: "light",
    },
    {
      title: "応答が背景色以外の問い合わせへのrgbの応答のとき配色なしになる",
      reply: "\u001B]10;rgb:eeee/eeee/eeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答が背景色以外の問い合わせへの#の応答のとき配色なしになる",
      reply: "\u001B]10;#eeeeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答のrgbの赤が5桁のとき配色なしになる",
      reply: "\u001B]11;rgb:eeeee/eeee/eeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答のrgbの青が5桁のとき配色なしになる",
      reply: "\u001B]11;rgb:eeee/eeee/eeeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答のrgbの成分が2つのとき配色なしになる",
      reply: "\u001B]11;rgb:eeee/eeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答のrgbの緑が空のとき配色なしになる",
      reply: "\u001B]11;rgb:eeee//eeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答の色の書式がrgbでも#でもないとき配色なしになる",
      reply: "\u001B]11;hsl:1/2/3\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答の#が4桁のとき配色なしになる",
      reply: "\u001B]11;#eeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答の#が8桁のとき配色なしになる",
      reply: "\u001B]11;#eeeeeeee\u001B\\",
      colorScheme: undefined,
    },
    {
      title: "応答がPrimary DAの応答だけのとき配色なしになる",
      reply: "\u001B[?62;22c",
      colorScheme: undefined,
    },
    {
      title: "応答が空のとき配色なしになる",
      reply: "",
      colorScheme: undefined,
    },
  ])("[positive] $title", ({ reply, colorScheme }) => {
    const result = toTerminalColorScheme(reply);

    expect(result).toBe(colorScheme);
  });
});
