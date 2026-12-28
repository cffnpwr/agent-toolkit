import { describe, expect, test } from "bun:test";

import { toLanguageColors } from "./languageColors.ts";

describe("toLanguageColors", () => {
  test("[positive] shikiの言語のIDがLinguistの言語名と大文字と小文字だけ異なるときその言語の色を出力する", () => {
    const shikiLanguages = [
      { id: "typescript", aliases: [], scopeName: "source.shiki" },
    ];
    const linguistLanguages = [
      { name: "TypeScript", tmScope: "source.ts", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ typescript: "#000001" });
  });

  test("[positive] shikiの言語のIDがLinguistの言語名の空白をハイフンに置き換えた名前のときその言語の色を出力する", () => {
    const shikiLanguages = [
      { id: "emacs-lisp", aliases: [], scopeName: "source.shiki" },
    ];
    const linguistLanguages = [
      { name: "Emacs Lisp", tmScope: "source.emacs", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ "emacs-lisp": "#000001" });
  });

  test("[positive] shikiの言語のIDがLinguistの大文字を含む別名のときその言語の色を出力する", () => {
    const shikiLanguages = [
      { id: "viml", aliases: [], scopeName: "source.shiki" },
    ];
    const linguistLanguages = [
      {
        name: "Vim Script",
        aliases: ["vim", "VimL"],
        tmScope: "source.vim",
        color: "#000001",
      },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ viml: "#000001" });
  });

  test("[positive] shikiの言語の別名だけがLinguistの言語と一致するときその言語の色を出力する", () => {
    const shikiLanguages = [
      {
        id: "shellscript",
        aliases: ["bash", "shell"],
        scopeName: "source.shiki",
      },
    ];
    const linguistLanguages = [
      { name: "Shell", tmScope: "source.shell", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ shellscript: "#000001" });
  });

  test("[positive] shikiの言語の表示名だけがLinguistの言語と一致するときその言語の色を出力する", () => {
    const shikiLanguages = [
      {
        id: "vb",
        aliases: ["cmd"],
        displayName: "Visual Basic",
        scopeName: "source.shiki",
      },
    ];
    const linguistLanguages = [
      { name: "Visual Basic", tmScope: "source.vbnet", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ vb: "#000001" });
  });

  test("[positive] shikiの言語のスコープ名だけがLinguistの言語と一致するときその言語の色を出力する", () => {
    const shikiLanguages = [
      {
        id: "reg",
        aliases: [],
        displayName: "Windows Registry Script",
        scopeName: "source.reg",
      },
    ];
    const linguistLanguages = [
      { name: "Registry Entries", tmScope: "source.reg", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({ reg: "#000001" });
  });

  test("[positive] shikiの言語の値がそれぞれ別のLinguistの言語と一致するときID・別名・表示名・スコープ名の順で最初に一致した言語の色を出力する", () => {
    const shikiLanguages = [
      {
        id: "by-id",
        aliases: ["by-alias"],
        displayName: "By Display Name",
        scopeName: "source.scope",
      },
      {
        id: "first",
        aliases: ["by-alias"],
        displayName: "By Display Name",
        scopeName: "source.scope",
      },
      {
        id: "second",
        aliases: [],
        displayName: "By Display Name",
        scopeName: "source.scope",
      },
    ];
    const linguistLanguages = [
      { name: "By ID", tmScope: "source.id", color: "#000001" },
      { name: "By Alias", tmScope: "source.alias", color: "#000002" },
      { name: "By Display Name", tmScope: "source.display", color: "#000003" },
      { name: "By Scope Name", tmScope: "source.scope", color: "#000004" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({
      "by-id": "#000001",
      first: "#000002",
      second: "#000003",
    });
  });

  test("[positive] 最初に一致したLinguistの言語に色がないとき後の値で一致する言語の色を出力しない", () => {
    const shikiLanguages = [
      { id: "diff", aliases: ["patch"], scopeName: "source.shiki" },
    ];
    const linguistLanguages = [
      { name: "Diff", tmScope: "source.diff" },
      { name: "Patch", tmScope: "source.patch", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({});
  });

  test("[positive] shikiの言語がLinguistのどの言語とも一致しないとき色を出力しない", () => {
    const shikiLanguages = [
      {
        id: "jsx",
        aliases: [],
        displayName: "JSX",
        scopeName: "source.js.jsx",
      },
    ];
    const linguistLanguages = [
      { name: "JavaScript", tmScope: "source.js", color: "#000001" },
    ];

    const result = toLanguageColors(shikiLanguages, linguistLanguages);

    expect(result).toEqual({});
  });
});
