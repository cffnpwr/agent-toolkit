import cffnpwrConfig from "@cffnpwr/eslint-config";
import tsEslintParser from "@typescript-eslint/parser";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";

const files = ["**/*.{js,ts,tsx}"];

export default defineConfig([
  globalIgnores(["dist/"]),
  {
    files,
    languageOptions: {
      parser: tsEslintParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["*.config.ts", "scripts/**/*.ts"],
    languageOptions: {
      globals: globals.bunBuiltin,
    },
  },
  {
    files,
    extends: cffnpwrConfig(),
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "error",
    },
  },
]);
