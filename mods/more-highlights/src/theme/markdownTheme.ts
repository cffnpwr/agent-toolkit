import type { FontStyle } from "@shikijs/vscode-textmate";
import type { ThemeRegistration } from "shiki/core";

import { Theme } from "@shikijs/vscode-textmate";
import { normalizeTheme } from "shiki/core";

import { SCOPE_NAMES_BY_STYLE } from "./scopeNames.ts";

const ROOT_SCOPE_NAME = "text.html.markdown";
const UNSET_COLOR_ID = 0;

// 型定義の`FontStyle`が`const enum`で値を参照できないため、同じ値を定義
const FONT_STYLES = {
  notSet: -1,
  italic: 1,
  bold: 2,
  underline: 4,
  strikethrough: 8,
} as const satisfies {
  notSet: FontStyle.NotSet;
  italic: FontStyle.Italic;
  bold: FontStyle.Bold;
  underline: FontStyle.Underline;
  strikethrough: FontStyle.Strikethrough;
};

type ScopePath = Parameters<Theme["match"]>[0];

export type TextStyle = {
  color?: string;
  weight?: "bold";
  italic?: true;
  underline?: true;
  strikethrough?: true;
};

export type StyleName = keyof typeof SCOPE_NAMES_BY_STYLE;

export type MarkdownTheme = {
  foreground: string;
  background: string;
  styles: Record<StyleName, TextStyle>;
};

const toScopePath = (scopeNames: readonly string[]): ScopePath => {
  return scopeNames.reduce<ScopePath>(
    // `ScopeStack`が公開されていないため、`Theme.match`の引数と同じ形のオブジェクトで代用
    (parent, scopeName) => ({ parent, scopeName }) as ScopePath,
    null,
  );
};

export const toTypefaceStyle = (fontStyle: number): TextStyle => {
  const { italic, bold, underline, strikethrough } = FONT_STYLES;

  return {
    ...((fontStyle & bold) !== 0 && { weight: "bold" }),
    ...((fontStyle & italic) !== 0 && { italic: true }),
    ...((fontStyle & underline) !== 0 && { underline: true }),
    ...((fontStyle & strikethrough) !== 0 && { strikethrough: true }),
  };
};

const toTextStyle = (
  theme: Theme,
  scopeNames: readonly string[],
): TextStyle => {
  const { notSet } = FONT_STYLES;
  const defaults = theme.getDefaults();
  const scopePathNames = [ROOT_SCOPE_NAME, ...scopeNames];
  // 色と書体を指定する最も内側のスコープの値を使用するため外側から順に照合
  const matches = scopePathNames.map((_, index) => {
    return theme.match(toScopePath(scopePathNames.slice(0, index + 1)));
  });
  const fontStyle = matches
    .map((match) => match?.fontStyle ?? notSet)
    .findLast((matched) => matched !== notSet) ?? defaults.fontStyle;
  const colorId = matches
    .map((match) => match?.foregroundId ?? UNSET_COLOR_ID)
    .findLast((id) => id !== UNSET_COLOR_ID) ?? defaults.foregroundId;

  return {
    // 端末の既定の文字色で描画するため、テーマの既定の文字色と同じ色の指定を省略
    ...(colorId !== defaults.foregroundId && {
      color: theme.getColorMap()[colorId],
    }),
    ...toTypefaceStyle(fontStyle),
  };
};

export const toMarkdownTheme = (
  registration: ThemeRegistration,
): MarkdownTheme => {
  const resolvedTheme = normalizeTheme(registration);
  const theme = Theme.createFromRawTheme(resolvedTheme);
  const toStyle = (name: StyleName): TextStyle => {
    return toTextStyle(theme, SCOPE_NAMES_BY_STYLE[name]);
  };

  return {
    foreground: resolvedTheme.fg,
    background: resolvedTheme.bg,
    styles: {
      heading1: toStyle("heading1"),
      heading2: toStyle("heading2"),
      heading3: toStyle("heading3"),
      heading4: toStyle("heading4"),
      heading5: toStyle("heading5"),
      heading6: toStyle("heading6"),
      strong: toStyle("strong"),
      emphasis: toStyle("emphasis"),
      strikethrough: toStyle("strikethrough"),
      inlineCode: toStyle("inlineCode"),
      escape: toStyle("escape"),
      linkText: toStyle("linkText"),
      linkUrl: toStyle("linkUrl"),
      linkTitle: toStyle("linkTitle"),
      imageText: toStyle("imageText"),
      imageUrl: toStyle("imageUrl"),
      referenceLabel: toStyle("referenceLabel"),
      definitionUrl: toStyle("definitionUrl"),
      autolink: toStyle("autolink"),
      quote: toStyle("quote"),
      list: toStyle("list"),
      listMarker: toStyle("listMarker"),
      thematicBreak: toStyle("thematicBreak"),
      paragraph: toStyle("paragraph"),
      fenceInfo: toStyle("fenceInfo"),
      fencedCode: toStyle("fencedCode"),
      indentedCode: toStyle("indentedCode"),
    },
  };
};
