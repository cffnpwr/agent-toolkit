import { array, object, parse, record, string } from "valibot";

const LANGUAGE_INDEX_SCHEMA = object({
  languages: record(string(), array(string())),
  aliases: record(string(), string()),
});

export type LanguageIndex = {
  embeddedLanguageIds: ReadonlyMap<string, readonly string[]>;
  aliases: ReadonlyMap<string, string>;
};

export const parseLanguageIndex = (index: unknown): LanguageIndex => {
  const { languages, aliases } = parse(LANGUAGE_INDEX_SCHEMA, index);

  return {
    embeddedLanguageIds: new Map(Object.entries(languages)),
    aliases: new Map(Object.entries(aliases)),
  };
};

export const toLanguageId = (
  index: LanguageIndex,
  languageName: string,
): string | undefined => {
  const lowerCasedName = languageName.toLowerCase();
  const id = index.aliases.get(lowerCasedName) ?? lowerCasedName;

  return index.embeddedLanguageIds.has(id) ? id : undefined;
};

export const toIdsWithEmbeddedLanguages = (
  index: LanguageIndex,
  languageIds: readonly string[],
): string[] => {
  const foundIds = new Set<string>();
  const addWithEmbeddedLanguages = (id: string): void => {
    if (foundIds.has(id)) {
      return;
    }

    foundIds.add(id);
    index.embeddedLanguageIds.get(id)?.forEach(addWithEmbeddedLanguages);
  };
  languageIds.forEach(addWithEmbeddedLanguages);

  return [...foundIds];
};
