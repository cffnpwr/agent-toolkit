import type { Rolldown } from "tsdown";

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
): ManifestFile[] => {
  const { name, version, description, author, license } = metadata;
  const manifest = { name, version, description, author, license };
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

    for (const file of toManifestFiles(metadata, moduleFileNames)) {
      this.emitFile({ type: "asset", ...file });
    }
  },
});
