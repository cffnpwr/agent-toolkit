import type { Rolldown } from "tsdown";

import { bundledThemesInfo } from "shiki/themes";

const THEME_FIELDS = {
  darkTheme: {
    themeType: "dark",
    title: "Dark theme",
    description: "Shiki theme used while Claude Code's theme is dark",
    default: "github-dark",
  },
  lightTheme: {
    themeType: "light",
    title: "Light theme",
    description: "Shiki theme used while Claude Code's theme is light",
    default: "github-light",
  },
} as const;

type Theme = {
  id: string;
  type: "dark" | "light";
};

type PackageMetadata = {
  name: string;
  version: string;
  description: string;
  author: {
    name: string;
  };
  license: string;
};

type ManifestFile = {
  fileName: string;
  source: string;
};

export const toManifestFiles = (
  metadata: PackageMetadata,
  moduleFileNames: readonly string[],
  themes: readonly Theme[],
): ManifestFile[] => {
  const { name, version, description, author, license } = metadata;
  const userConfig = Object.fromEntries(
    Object.entries(THEME_FIELDS).map(([fieldName, field]) => {
      const { themeType, ...rest } = field;
      const options = themes
        .filter((theme) => theme.type === themeType)
        .map((theme) => theme.id);

      return [fieldName, { type: "string", ...rest, options }];
    }),
  );
  const manifest = { name, version, description, author, license, userConfig };
  const hooks = {
    // モジュールのパスは`hooks.json`があるディレクトリからの相対パス
    modules: moduleFileNames.map((fileName) => `../${fileName}`),
  };

  return [
    { fileName: ".claude-plugin/plugin.json", source: JSON.stringify(manifest) },
    { fileName: "hooks/hooks.json", source: JSON.stringify(hooks) },
  ];
};

export const pluginManifest = (
  metadata: PackageMetadata,
): Rolldown.Plugin => ({
  name: "more-highlights:plugin-manifest",
  generateBundle(_options, bundle) {
    const moduleFileNames = Object.values(bundle)
      .filter((output) => output.type === "chunk" && output.isEntry)
      .map((output) => output.fileName);

    const files = toManifestFiles(metadata, moduleFileNames, bundledThemesInfo);
    for (const file of files) {
      this.emitFile({ type: "asset", ...file });
    }
  },
});
