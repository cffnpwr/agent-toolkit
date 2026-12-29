import { describe, expect, test } from "bun:test";

import type { LineRange } from "./lineBreak.ts";

import { toLineRanges } from "./lineBreak.ts";

type LineRangeCase = {
  title: string;
  text: string;
  maxWidth: number;
  lineRanges: LineRange[];
};

describe("toLineRanges", () => {
  test.each<LineRangeCase>([
    {
      title: "文字列の幅が行の幅と同じとき1行にする",
      text: "ab cd",
      maxWidth: 5,
      lineRanges: [{ start: 0, end: 5, width: 5 }],
    },
    {
      title: "文字列の幅が行の幅を1桁超えるとき空白の位置で折り返して空白を行に含めない",
      text: "ab cd",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 2, width: 2 },
        { start: 3, end: 5, width: 2 },
      ],
    },
    {
      title: "行の途中に連続した空白があるとき空白を行に含める",
      text: "ab  cd ef",
      maxWidth: 6,
      lineRanges: [
        { start: 0, end: 6, width: 6 },
        { start: 7, end: 9, width: 2 },
      ],
    },
    {
      title: "折り返す位置の空白が行の幅より長いとき空白を行に含めない",
      text: "a    b",
      maxWidth: 3,
      lineRanges: [
        { start: 0, end: 1, width: 1 },
        { start: 5, end: 6, width: 1 },
      ],
    },
    {
      title: "空白のない文字列が行の幅より長いとき文字の間で折り返す",
      text: "abcdefgh",
      maxWidth: 3,
      lineRanges: [
        { start: 0, end: 3, width: 3 },
        { start: 3, end: 6, width: 3 },
        { start: 6, end: 8, width: 2 },
      ],
    },
    {
      title: "行の幅より長い単語が空白の後にあるとき単語を次の行から始めて文字の間で折り返す",
      text: "ab cdefgh",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 2, width: 2 },
        { start: 3, end: 7, width: 4 },
        { start: 7, end: 9, width: 2 },
      ],
    },
    {
      title: "行の幅より長い単語の後に単語があるとき分割した最後の行に次の単語を続ける",
      text: "abcde f",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 4, width: 4 },
        { start: 4, end: 7, width: 3 },
      ],
    },
    {
      title: "2桁の文字が続くとき文字の間で折り返す",
      text: "日本語です",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 2, width: 4 },
        { start: 2, end: 4, width: 4 },
        { start: 4, end: 5, width: 2 },
      ],
    },
    {
      title: "1桁の文字の単語の直後に2桁の文字があるとき単語と2桁の文字の間で折り返す",
      text: "abc日本",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 3, width: 3 },
        { start: 3, end: 5, width: 4 },
      ],
    },
    {
      title: "2桁の文字の直後に1桁の文字の単語があるとき2桁の文字と単語の間で折り返す",
      text: "日本ab",
      maxWidth: 5,
      lineRanges: [
        { start: 0, end: 2, width: 4 },
        { start: 2, end: 4, width: 2 },
      ],
    },
    {
      title: "空白の後に2桁の文字が続くとき行に収まる2桁の文字までを空白の前の単語と同じ行にする",
      text: "a 日本",
      maxWidth: 4,
      lineRanges: [
        { start: 0, end: 3, width: 4 },
        { start: 3, end: 4, width: 2 },
      ],
    },
    {
      title: "空白の後に2桁の文字が続き文字列の幅が行の幅と同じとき1行にする",
      text: "a 日本",
      maxWidth: 6,
      lineRanges: [{ start: 0, end: 4, width: 6 }],
    },
    {
      title: "複数のコードポイントで構成する絵文字が続くとき絵文字の間で折り返す",
      text: "👨‍👩‍👧👨‍👩‍👧",
      maxWidth: 2,
      lineRanges: [
        { start: 0, end: 8, width: 2 },
        { start: 8, end: 16, width: 2 },
      ],
    },
    {
      title: "結合文字を含む文字が続くとき結合文字を直前の文字と同じ行にする",
      text: "e\u0301e\u0301e\u0301",
      maxWidth: 2,
      lineRanges: [
        { start: 0, end: 4, width: 2 },
        { start: 4, end: 6, width: 1 },
      ],
    },
    {
      title: "文字列が空白で始まるとき先頭の空白を行に含めない",
      text: " a",
      maxWidth: 2,
      lineRanges: [{ start: 1, end: 2, width: 1 }],
    },
    {
      title: "文字列が空白で終わるとき末尾の空白を行に含めない",
      text: "a ",
      maxWidth: 2,
      lineRanges: [{ start: 0, end: 1, width: 1 }],
    },
    {
      title: "文字列が空のとき行を作らない",
      text: "",
      maxWidth: 2,
      lineRanges: [],
    },
  ])("[positive] $title", ({ text, maxWidth, lineRanges }) => {
    const result = toLineRanges(text, maxWidth);

    expect(result).toEqual(lineRanges);
  });
});
