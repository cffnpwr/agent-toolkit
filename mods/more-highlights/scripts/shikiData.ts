import type { LanguageRegistration, ThemeRegistration } from "shiki";
import type { Rolldown } from "tsdown";

import * as linguistLanguages from "linguist-languages";
import { bundledLanguagesInfo } from "shiki/langs";
import { bundledThemesInfo } from "shiki/themes";

import type { LinguistLanguage } from "./languageColors.ts";

import { toLanguageColors } from "./languageColors.ts";

type LoadedLanguage = {
  id: string;
  aliases: readonly string[];
  registrations: readonly LanguageRegistration[];
};

type LoadedTheme = {
  id: string;
  type: "light" | "dark";
  registration: ThemeRegistration;
};

type DataFile = {
  fileName: string;
  source: string;
};

export const toDataFiles = (
  languages: readonly LoadedLanguage[],
  themes: readonly LoadedTheme[],
  linguistLanguages: readonly LinguistLanguage[],
): DataFile[] => {
  // 埋め込み言語は複数の言語から重複して参照されるため`name`で1件にまとめる
  const grammars = new Map(
    languages
      .flatMap((language) => language.registrations)
      .map((registration) => [registration.name, registration]),
  );
  const aliasEntries = languages.flatMap(
    ({ id, aliases }) => aliases.map((alias): [string, string] => [alias, id]),
  );
  const aliases = new Map(aliasEntries);
  const aliasesById = new Map(
    languages.map((language) => [language.id, language.aliases]),
  );
  const toEmbeddedLanguageIds = (
    { embeddedLangs = [], embeddedLangsLazy = [] }: LanguageRegistration,
  ): string[] => {
    const ids = [...embeddedLangs, ...embeddedLangsLazy]
      .map((name) => aliases.get(name) ?? name)
      // 同梱していない言語は読み込めないため除外
      .filter((id) => grammars.has(id));

    return [...new Set(ids)];
  };
  const index = {
    languages: Object.fromEntries(
      grammars.values().map((registration): [string, string[]] => {
        return [registration.name, toEmbeddedLanguageIds(registration)];
      }),
    ),
    aliases: Object.fromEntries(aliasEntries),
    colors: toLanguageColors(
      grammars.values().toArray().map((registration) => ({
        id: registration.name,
        aliases: aliasesById.get(registration.name) ?? [],
        displayName: registration.displayName,
        scopeName: registration.scopeName,
      })),
      linguistLanguages,
    ),
    themes: Object.fromEntries(themes.map((theme) => [theme.id, theme.type])),
  };

  return [
    ...grammars.values().map((registration) => ({
      fileName: `langs/${registration.name}.json`,
      source: JSON.stringify(registration),
    })),
    ...themes.map((theme) => ({
      fileName: `themes/${theme.id}.json`,
      source: JSON.stringify(theme.registration),
    })),
    { fileName: "index.json", source: JSON.stringify(index) },
  ];
};

export const shikiData = (): Rolldown.Plugin => ({
  name: "more-highlights:shiki-data",
  async generateBundle() {
    const languages = await Promise.all(
      bundledLanguagesInfo.map(async (info) => ({
        id: info.id,
        aliases: info.aliases ?? [],
        registrations: (await info.import()).default,
      })),
    );
    const themes = await Promise.all(
      bundledThemesInfo.map(async (info) => ({
        id: info.id,
        type: info.type,
        registration: (await info.import()).default,
      })),
    );

    const files = toDataFiles(
      languages,
      themes,
      Object.values(linguistLanguages),
    );

    for (const file of files) {
      this.emitFile({ type: "asset", ...file });
    }
  },
});
