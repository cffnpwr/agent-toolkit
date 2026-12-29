import type {
  LanguageRegistration,
  ThemedToken,
  ThemeRegistration,
} from "shiki/core";

import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import type { TextStyle } from "../theme/markdownTheme.ts";

import type { LanguageIndex } from "./languageIndex.ts";

import { memoize } from "../memoize.ts";
import { toTypefaceStyle } from "../theme/markdownTheme.ts";

import {
  parseLanguageIndex,
  toIdsWithEmbeddedLanguages,
  toLanguageColor,
  toLanguageId,
} from "./languageIndex.ts";

const INDEX_FILE_NAME = "index.json";
const HIGHLIGHTED_CODE_LIMIT = 64;

type ReadDataFile = (fileName: string) => Promise<string>;

type Theme = {
  id: string;
  registration: ThemeRegistration;
};

type TokenLines = readonly (readonly CodeToken[])[];

export type CodeToken = {
  content: string;
  style: TextStyle;
};

export type HighlightCode = (
  languageName: string,
  code: string,
) => TokenLines | undefined;

export type Highlight = {
  highlightCode: HighlightCode;
  toLanguageColor: (languageName: string) => string | undefined;
};

export type PrepareHighlight = (
  readDataFile: ReadDataFile,
  theme: Theme,
  languageNames: readonly string[],
) => Promise<Highlight>;

const toCodeToken = (
  { content, color, fontStyle = 0 }: ThemedToken,
): CodeToken => {
  return {
    content,
    style: {
      ...(color !== undefined && { color }),
      ...toTypefaceStyle(fontStyle),
    },
  };
};

export const createCodeHighlighter = (): PrepareHighlight => {
  const highlighter = createHighlighterCoreSync({
    // 対応していない正規表現で例外が発生しないようにするため、その正規表現だけを無効化
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  const grammars = new Map<string, Promise<LanguageRegistration>>();
  const tokenizers = new Map<string, (code: string) => TokenLines>();
  let languageIndex: Promise<LanguageIndex> | undefined;

  const loadGrammar = async (
    readDataFile: ReadDataFile,
    languageId: string,
  ): Promise<LanguageRegistration> => {
    const grammar = await readDataFile(`langs/${languageId}.json`);

    return JSON.parse(grammar) as LanguageRegistration;
  };

  return async (readDataFile, theme, languageNames) => {
    if (languageNames.length === 0) {
      return {
        highlightCode: () => undefined,
        toLanguageColor: () => undefined,
      };
    }

    languageIndex ??= readDataFile(INDEX_FILE_NAME).then((index) => {
      return parseLanguageIndex(JSON.parse(index));
    });
    const index = await languageIndex;
    const languageIds = languageNames.flatMap((languageName) => {
      return toLanguageId(index, languageName) ?? [];
    });
    const registrations = await Promise.all(
      toIdsWithEmbeddedLanguages(index, languageIds).map((languageId) => {
        const grammar = grammars.get(languageId)
          ?? loadGrammar(readDataFile, languageId);
        grammars.set(languageId, grammar);

        return grammar;
      }),
    );
    const loadedLanguageIds = highlighter.getLoadedLanguages();
    highlighter.loadLanguageSync(
      registrations.filter(({ name }) => !loadedLanguageIds.includes(name)),
    );
    if (!highlighter.getLoadedThemes().includes(theme.id)) {
      highlighter.loadThemeSync({ ...theme.registration, name: theme.id });
    }

    const highlightCode: HighlightCode = (languageName, code) => {
      const languageId = toLanguageId(index, languageName);
      if (languageId === undefined) {
        return undefined;
      }

      const tokenizerKey = `${theme.id}/${languageId}`;
      const tokenize = tokenizers.get(tokenizerKey) ?? memoize((source) => {
        return highlighter
          .codeToTokensBase(source, { lang: languageId, theme: theme.id })
          .map((line) => line.map(toCodeToken));
      }, HIGHLIGHTED_CODE_LIMIT);
      tokenizers.set(tokenizerKey, tokenize);

      return tokenize(code);
    };

    return {
      highlightCode,
      toLanguageColor: (languageName) => toLanguageColor(index, languageName),
    };
  };
};
