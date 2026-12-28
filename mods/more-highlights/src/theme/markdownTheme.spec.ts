import { describe, expect, test } from "bun:test";

import type { ThemeRegistration } from "shiki/core";

import { toMarkdownTheme } from "./markdownTheme.ts";

describe("toMarkdownTheme", () => {
  test("[positive] テーマが記法ごとに色と書体を指定するとき記法ごとのスタイルを返す", () => {
    const theme: ThemeRegistration = {
      name: "fixture",
      type: "dark",
      colors: {
        "editor.foreground": "#aaaaaa",
        "editor.background": "#111111",
      },
      tokenColors: [
        {
          scope: "heading.1",
          settings: { foreground: "#000001", fontStyle: "bold" },
        },
        { scope: "heading.2", settings: { foreground: "#000002" } },
        { scope: "heading.3", settings: { foreground: "#000003" } },
        { scope: "heading.4", settings: { foreground: "#000004" } },
        { scope: "heading.5", settings: { foreground: "#000005" } },
        { scope: "heading.6", settings: { foreground: "#000006" } },
        {
          scope: "markup.bold",
          settings: { foreground: "#000007", fontStyle: "bold" },
        },
        { scope: "markup.italic", settings: { fontStyle: "italic" } },
        {
          scope: "markup.strikethrough",
          settings: { fontStyle: "strikethrough" },
        },
        { scope: "markup.inline.raw", settings: { foreground: "#000008" } },
        {
          scope: "constant.character.escape",
          settings: { foreground: "#000009" },
        },
        {
          scope: "string.other.link.title",
          settings: { foreground: "#00000a", fontStyle: "underline" },
        },
        { scope: "markup.underline.link", settings: { foreground: "#00000b" } },
        {
          scope: "string.other.link.description.title",
          settings: { foreground: "#00000c" },
        },
        {
          scope: "meta.image.inline string.other.link.description",
          settings: { foreground: "#00000d" },
        },
        {
          scope: "markup.underline.link.image",
          settings: { foreground: "#00000e" },
        },
        {
          scope: "constant.other.reference.link",
          settings: { foreground: "#00000f" },
        },
        {
          scope: "meta.link.reference.def markup.underline.link",
          settings: { foreground: "#000010" },
        },
        {
          scope: "meta.link.inet markup.underline.link",
          settings: { foreground: "#000011" },
        },
        {
          scope: "markup.quote",
          settings: {
            foreground: "#000012",
            fontStyle: "italic bold underline strikethrough",
          },
        },
        { scope: "markup.list", settings: { foreground: "#000013" } },
        {
          scope: "punctuation.definition.list.begin",
          settings: { foreground: "#000014" },
        },
        { scope: "meta.separator", settings: { foreground: "#000015" } },
        {
          scope: "fenced_code.block.language",
          settings: { foreground: "#00001c" },
        },
        {
          scope: "markup.fenced_code.block",
          settings: { foreground: "#00001d" },
        },
        { scope: "markup.raw.block", settings: { foreground: "#00001e" } },
      ],
    };

    const markdownTheme = toMarkdownTheme(theme);

    expect(markdownTheme).toEqual({
      foreground: "#aaaaaa",
      background: "#111111",
      styles: {
        heading1: { color: "#000001", weight: "bold" },
        heading2: { color: "#000002" },
        heading3: { color: "#000003" },
        heading4: { color: "#000004" },
        heading5: { color: "#000005" },
        heading6: { color: "#000006" },
        strong: { color: "#000007", weight: "bold" },
        emphasis: { italic: true },
        strikethrough: { strikethrough: true },
        inlineCode: { color: "#000008" },
        escape: { color: "#000009" },
        linkText: { color: "#00000A", underline: true },
        linkUrl: { color: "#00000B" },
        linkTitle: { color: "#00000C" },
        imageText: { color: "#00000D" },
        imageUrl: { color: "#00000E" },
        referenceLabel: { color: "#00000F" },
        definitionUrl: { color: "#000010" },
        autolink: { color: "#000011" },
        quote: {
          color: "#000012",
          weight: "bold",
          italic: true,
          underline: true,
          strikethrough: true,
        },
        list: { color: "#000013" },
        listMarker: { color: "#000014" },
        thematicBreak: { color: "#000015" },
        paragraph: {},
        fenceInfo: { color: "#00001C" },
        fencedCode: { color: "#00001D" },
        indentedCode: { color: "#00001E" },
      },
    });
  });

  test("[positive] テーマが段落だけに色を指定するとき段落の中の記法のスタイルだけに色を付ける", () => {
    const theme: ThemeRegistration = {
      name: "fixture",
      type: "dark",
      colors: {
        "editor.foreground": "#aaaaaa",
        "editor.background": "#111111",
      },
      tokenColors: [
        { scope: "meta.paragraph", settings: { foreground: "#000016" } },
      ],
    };

    const markdownTheme = toMarkdownTheme(theme);

    expect(markdownTheme).toEqual({
      foreground: "#aaaaaa",
      background: "#111111",
      styles: {
        heading1: {},
        heading2: {},
        heading3: {},
        heading4: {},
        heading5: {},
        heading6: {},
        strong: { color: "#000016" },
        emphasis: { color: "#000016" },
        strikethrough: { color: "#000016" },
        inlineCode: { color: "#000016" },
        escape: { color: "#000016" },
        linkText: { color: "#000016" },
        linkUrl: { color: "#000016" },
        linkTitle: { color: "#000016" },
        imageText: { color: "#000016" },
        imageUrl: { color: "#000016" },
        referenceLabel: { color: "#000016" },
        definitionUrl: {},
        autolink: { color: "#000016" },
        quote: { color: "#000016" },
        list: { color: "#000016" },
        listMarker: {},
        thematicBreak: {},
        paragraph: { color: "#000016" },
        fenceInfo: {},
        fencedCode: {},
        indentedCode: {},
      },
    });
  });

  test("[positive] テーマが外側と内側のスコープに色と書体を指定するとき内側の指定を優先して外側の指定を継承する", () => {
    const theme: ThemeRegistration = {
      name: "fixture",
      type: "dark",
      colors: {
        "editor.foreground": "#aaaaaa",
        "editor.background": "#111111",
      },
      tokenColors: [
        { scope: "text.html.markdown", settings: { foreground: "#000017" } },
        { scope: "meta.paragraph", settings: { foreground: "#000018" } },
        { scope: "markup.bold", settings: { fontStyle: "bold" } },
        {
          scope: "markup.quote",
          settings: { foreground: "#000019", fontStyle: "bold" },
        },
        {
          scope: "markup.list",
          settings: { foreground: "#00001a", fontStyle: "italic" },
        },
        {
          scope: "markup.heading",
          settings: { foreground: "#00001b", fontStyle: "bold" },
        },
        {
          scope: "entity.name.section",
          settings: { fontStyle: "underline" },
        },
        {
          scope: "meta.link.inline",
          settings: { fontStyle: "strikethrough" },
        },
        { scope: "meta.link.reference", settings: { fontStyle: "underline" } },
        { scope: "meta.image.inline", settings: { fontStyle: "italic" } },
        {
          scope: "markup.fenced_code.block",
          settings: { fontStyle: "italic" },
        },
      ],
    };

    const markdownTheme = toMarkdownTheme(theme);

    expect(markdownTheme).toEqual({
      foreground: "#aaaaaa",
      background: "#111111",
      styles: {
        heading1: { color: "#00001B", underline: true },
        heading2: { color: "#00001B", underline: true },
        heading3: { color: "#00001B", underline: true },
        heading4: { color: "#00001B", underline: true },
        heading5: { color: "#00001B", underline: true },
        heading6: { color: "#00001B", underline: true },
        strong: { color: "#000018", weight: "bold" },
        emphasis: { color: "#000018" },
        strikethrough: { color: "#000018" },
        inlineCode: { color: "#000018" },
        escape: { color: "#000018" },
        linkText: { color: "#000018", strikethrough: true },
        linkUrl: { color: "#000018", strikethrough: true },
        linkTitle: { color: "#000018", strikethrough: true },
        imageText: { color: "#000018", italic: true },
        imageUrl: { color: "#000018", italic: true },
        referenceLabel: { color: "#000018", underline: true },
        definitionUrl: { color: "#000017", underline: true },
        autolink: { color: "#000018" },
        quote: { color: "#000018", weight: "bold" },
        list: { color: "#000018", italic: true },
        listMarker: { color: "#00001A", italic: true },
        thematicBreak: { color: "#000017" },
        paragraph: { color: "#000018" },
        fenceInfo: { color: "#000017", italic: true },
        fencedCode: { color: "#000017", italic: true },
        indentedCode: { color: "#000017" },
      },
    });
  });
});
