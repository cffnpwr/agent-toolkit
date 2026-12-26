import type { Rolldown } from "tsdown";

const MEBIBYTE = 1024 * 1024;
const MODULE_SIZE_LIMITS: SizeLimits = {
  moduleBytes: MEBIBYTE,
  totalBytes: 8 * MEBIBYTE,
};

type ModuleSize = {
  fileName: string;
  bytes: number;
};

type SizeLimits = {
  moduleBytes: number;
  totalBytes: number;
};

type ModuleViolation = {
  kind: "module";
  fileName: string;
  bytes: number;
  limitBytes: number;
};

type TotalViolation = {
  kind: "total";
  bytes: number;
  limitBytes: number;
};

type SizeViolation = ModuleViolation | TotalViolation;

export class ModuleSizeError extends Error {
  override readonly name = "ModuleSizeError" as const;

  constructor(violations: readonly SizeViolation[]) {
    super(`Hooks modules exceed the size limits: ${JSON.stringify(violations)}`);
  }
}

export const findSizeViolations = (
  modules: readonly ModuleSize[],
  limits: SizeLimits,
): SizeViolation[] => {
  const violations: SizeViolation[] = modules
    .filter((module) => module.bytes > limits.moduleBytes)
    .map((module) => ({ kind: "module", ...module, limitBytes: limits.moduleBytes }));

  const totalBytes = modules.reduce((sum, module) => sum + module.bytes, 0);
  if (totalBytes > limits.totalBytes) {
    violations.push({ kind: "total", bytes: totalBytes, limitBytes: limits.totalBytes });
  }

  return violations;
};

export const moduleSize = (): Rolldown.Plugin => ({
  name: "more-highlights:module-size",
  generateBundle(_options, bundle) {
    const modules = Object.values(bundle)
      .filter((output) => output.type === "chunk")
      .map((chunk) => ({
        fileName: chunk.fileName,
        bytes: Buffer.byteLength(chunk.code),
      }));

    const violations = findSizeViolations(modules, MODULE_SIZE_LIMITS);
    if (violations.length > 0) {
      throw new ModuleSizeError(violations);
    }
  },
});
