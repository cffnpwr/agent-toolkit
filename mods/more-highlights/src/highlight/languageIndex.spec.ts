import { describe, expect, test } from "bun:test";

import { ValiError } from "valibot";

import {
  parseLanguageIndex,
  toIdsWithEmbeddedLanguages,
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

const INDEX = parseLanguageIndex({
  languages: {
    css: [],
    html: ["css", "javascript"],
    javascript: [],
    markdown: ["html", "markdown"],
    text: [],
  },
  aliases: { js: "javascript", md: "markdown" },
});

describe("parseLanguageIndex", () => {
  test("[positive] 索引が言語と別名と他の項目を持つとき言語と別名だけを返す", () => {
    const index = {
      languages: { html: ["css"], css: [] },
      aliases: { htm: "html" },
      themes: { day: "light" },
    };

    const result = parseLanguageIndex(index);

    expect(result).toEqual({
      embeddedLanguageIds: new Map([["html", ["css"]], ["css", []]]),
      aliases: new Map([["htm", "html"]]),
    });
  });

  test.each<InvalidIndexCase>([
    {
      title: "索引に言語がないとき検証のエラーになる",
      index: { aliases: {} },
    },
    {
      title: "索引に別名がないとき検証のエラーになる",
      index: { languages: {} },
    },
    {
      title: "埋め込み言語が文字列の配列でないとき検証のエラーになる",
      index: { languages: { html: "css" }, aliases: {} },
    },
    {
      title: "別名の言語が文字列でないとき検証のエラーになる",
      index: { languages: {}, aliases: { htm: ["html"] } },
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
