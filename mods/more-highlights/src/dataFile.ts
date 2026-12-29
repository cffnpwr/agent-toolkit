import type { EngineInterface } from "claude-code";

export const readDataFile = (
  $: EngineInterface,
  fileName: string,
): Promise<string> => {
  return $.fs.read(`${$.plugin.root}/${fileName}`);
};
