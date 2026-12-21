/**
 * Shared flat ESLint configuration factory for Mana portal repositories.
 *
 * Usage in a portal's eslint.config.js:
 *
 *   import { createManaEslintConfig } from "@manacommunityapp/config/eslint";
 *   export default createManaEslintConfig({ tsconfigRootDir: import.meta.dirname });
 */
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export function createManaEslintConfig({ tsconfigRootDir = process.cwd() } = {}) {
  return tseslint.config(
    { ignores: ["dist", "node_modules", "coverage", "playwright-report"] },
    {
      files: ["**/*.{ts,tsx}"],
      extends: [js.configs.recommended, ...tseslint.configs.recommended],
      languageOptions: {
        ecmaVersion: 2023,
        globals: globals.browser,
        parserOptions: {
          tsconfigRootDir,
        },
      },
      plugins: {
        "react-hooks": reactHooks,
        "react-refresh": reactRefresh,
      },
      rules: {
        ...reactHooks.configs.recommended.rules,
        "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
        "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      },
    },
  );
}

export default createManaEslintConfig;
