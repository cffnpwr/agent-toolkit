import type { LanguageRegistration, ThemeRegistration } from "shiki";
import type { Rolldown } from "tsdown";

import { bundledLanguagesInfo } from "shiki/langs";
import { bundledThemesInfo } from "shiki/themes";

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
  const index = {
    languages: grammars.keys().toArray(),
    aliases: Object.fromEntries(aliasEntries),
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

    for (const file of toDataFiles(languages, themes)) {
      this.emitFile({ type: "asset", ...file });
    }
  },
});
