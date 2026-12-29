type ShikiLanguage = {
  id: string;
  aliases: readonly string[];
  displayName?: string;
  scopeName: string;
};

export type LinguistLanguage = {
  name: string;
  aliases?: readonly string[];
  tmScope: string;
  color?: string;
};

const toLinguistNames = (
  { name, aliases = [] }: LinguistLanguage,
): string[] => {
  // Linguistが空白をハイフンに置き換えた言語名でも言語を検索するため、その名前を追加
  return [name, name.replaceAll(/\s/g, "-"), ...aliases].map(
    (linguistName) => linguistName.toLowerCase(),
  );
};

export const toLanguageColors = (
  shikiLanguages: readonly ShikiLanguage[],
  linguistLanguages: readonly LinguistLanguage[],
): Record<string, string> => {
  const languagesByName = new Map(
    linguistLanguages.flatMap((language) => {
      return toLinguistNames(language).map(
        (name): [string, LinguistLanguage] => [name, language],
      );
    }),
  );
  const languagesByScopeName = new Map(
    linguistLanguages.map((language) => [language.tmScope, language]),
  );

  return Object.fromEntries(
    shikiLanguages.flatMap(
      ({ id, aliases, displayName, scopeName }): [string, string][] => {
        const names = [
          id,
          ...aliases,
          ...(displayName === undefined ? [] : [displayName]),
        ];
        const language = names
          .map((name) => languagesByName.get(name.toLowerCase()))
          .find((found) => found !== undefined)
          ?? languagesByScopeName.get(scopeName);

        return language?.color === undefined ? [] : [[id, language.color]];
      },
    ),
  );
};
