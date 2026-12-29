import { describe, expect, test } from "bun:test";

import { ValiError } from "valibot";

import {
  parseLanguageIndex,
  toIdsWithEmbeddedLanguages,
  toLanguageColor,
  toLanguageId,
} from "./languageIndex.ts";

type InvalidIndexCase = {
  title: string;
  index: unknown;
};

type LanguageIdCase = {
  title: string;
  languageName: string;
  expected: string | undefined;
};

type LanguageColorCase = {
  title: string;
  languageName: string;
  expected: string | undefined;
};

const INDEX = parseLanguageIndex({
  languages: {
    css: [],
    html: ["css", "javascript"],
    javascript: [],
    markdown: ["html", "markdown"],
    text: [],
  },
  aliases: { js: "javascript", md: "markdown" },
  colors: { javascript: "#000001", markdown: "#000002" },
});

describe("parseLanguageIndex", () => {
  test("[positive] 索引が言語と別名と言語色と他の項目を持つとき言語と別名と言語色だけを返す", () => {
    const index = {
      languages: { html: ["css"], css: [] },
      aliases: { htm: "html" },
      colors: { html: "#000001" },
      themes: { day: "light" },
    };

    const result = parseLanguageIndex(index);

    expect(result).toEqual({
      embeddedLanguageIds: new Map([["html", ["css"]], ["css", []]]),
      aliases: new Map([["htm", "html"]]),
      colors: new Map([["html", "#000001"]]),
    });
  });

  test.each<InvalidIndexCase>([
    {
      title: "索引に言語がないとき検証のエラーになる",
      index: { aliases: {}, colors: {} },
    },
    {
      title: "索引に別名がないとき検証のエラーになる",
      index: { languages: {}, colors: {} },
    },
    {
      title: "埋め込み言語が文字列の配列でないとき検証のエラーになる",
      index: { languages: { html: "css" }, aliases: {}, colors: {} },
    },
    {
      title: "別名の言語が文字列でないとき検証のエラーになる",
      index: { languages: {}, aliases: { htm: ["html"] }, colors: {} },
    },
    {
      title: "索引に言語色がないとき検証のエラーになる",
      index: { languages: {}, aliases: {} },
    },
    {
      title: "言語色が文字列でないとき検証のエラーになる",
      index: { languages: {}, aliases: {}, colors: { html: 1 } },
    },
  ])("[negative] $title", ({ index }) => {
    const parse = (): unknown => parseLanguageIndex(index);

    expect(parse).toThrow(ValiError);
  });
});

describe("toLanguageId", () => {
  test.each<LanguageIdCase>([
    {
      title: "言語名が言語のIDのときそのIDを返す",
      languageName: "html",
      expected: "html",
    },
    {
      title: "言語名が別名のとき別名が指す言語のIDを返す",
      languageName: "js",
      expected: "javascript",
    },
    {
      title: "言語名が大文字を含む言語のIDのとき小文字のIDを返す",
      languageName: "HTML",
      expected: "html",
    },
    {
      title: "言語名が大文字を含む別名のとき別名が指す言語のIDを返す",
      languageName: "Md",
      expected: "markdown",
    },
    {
      title: "言語名が索引にないときundefinedを返す",
      languageName: "unknown",
      expected: undefined,
    },
    {
      title: "言語名がオブジェクトの既定のプロパティ名のときundefinedを返す",
      languageName: "constructor",
      expected: undefined,
    },
  ])("[positive] $title", ({ languageName, expected }) => {
    const result = toLanguageId(INDEX, languageName);

    expect(result).toBe(expected);
  });
});

describe("toLanguageColor", () => {
  test.each<LanguageColorCase>([
    {
      title: "言語名が色のある言語のIDのときその言語の色を返す",
      languageName: "markdown",
      expected: "#000002",
    },
    {
      title: "言語名が色のある言語の大文字を含む別名のときその言語の色を返す",
      languageName: "JS",
      expected: "#000001",
    },
    {
      title: "言語名が色のない言語のIDのときundefinedを返す",
      languageName: "html",
      expected: undefined,
    },
    {
      title: "言語名が索引にないときundefinedを返す",
      languageName: "unknown",
      expected: undefined,
    },
  ])("[positive] $title", ({ languageName, expected }) => {
    const result = toLanguageColor(INDEX, languageName);

    expect(result).toBe(expected);
  });
});

describe("toIdsWithEmbeddedLanguages", () => {
  test("[positive] 言語が埋め込み言語を持たないときその言語だけを返す", () => {
    const result = toIdsWithEmbeddedLanguages(INDEX, ["text"]);

    expect(result).toEqual(["text"]);
  });

  test("[positive] 埋め込み言語が埋め込み言語を持つときすべての埋め込み言語を返す", () => {
    const result = toIdsWithEmbeddedLanguages(INDEX, ["markdown"]);

    expect(result).toEqual(["markdown", "html", "css", "javascript"]);
  });

  test("[positive] 複数の言語が同じ埋め込み言語を持つとき言語を重複させずに返す", () => {
    const result = toIdsWithEmbeddedLanguages(INDEX, ["html", "css", "html"]);

    expect(result).toEqual(["html", "css", "javascript"]);
  });

  test("[positive] 言語がないとき空の配列を返す", () => {
    const result = toIdsWithEmbeddedLanguages(INDEX, []);

    expect(result).toEqual([]);
  });
});
