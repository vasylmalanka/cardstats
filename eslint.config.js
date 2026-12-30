import { existsSync } from "node:fs";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { importBoundaries } from "./scripts/lint/import-boundaries.js";
import { platformSelectors, portableCoreRules } from "./scripts/lint/portable-core.js";
import { cardmarketActionSelectors } from "./scripts/lint/read-only-cardmarket.js";
import { unprovenTypeSelectors } from "./scripts/lint/unproven-types.js";

const onlyAdrComments = {
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        const text = comment.value.trim();
        if (/^docs\/adr\/\d{4}-[a-z0-9-]+\.md$/.test(text) && existsSync(`${import.meta.dirname}/${text}`)) continue;
        context.report({
          loc: comment.loc,
          message: "No comments, except a link to an existing ADR (docs/adr/NNNN-name.md). Make the code say it.",
        });
      }
    },
  }),
};

const JS = "js,mjs,cjs";
const TS = "ts,mts,cts,tsx";
const restrictedSyntax = (...selectors) => ({
  "no-restricted-syntax": ["error", ...unprovenTypeSelectors, ...selectors],
});

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.wrangler/**"] },
  js.configs.recommended,
  {
    files: [`**/*.{${JS},${TS}}`],
    plugins: { cardstats: { rules: { "only-adr-comments": onlyAdrComments, "import-boundaries": importBoundaries } } },
    linterOptions: { noInlineConfig: true },
    rules: { "cardstats/only-adr-comments": "error", "cardstats/import-boundaries": "error" },
  },
  {
    // docs/adr/0006-typescript-monorepo.md
    files: [`**/*.{${TS}}`],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/require-await": "off",
      ...restrictedSyntax(),
    },
  },
  {
    files: [`packages/core/**/*.{${JS},${TS}}`],
    rules: { ...portableCoreRules, ...restrictedSyntax(...platformSelectors) },
  },
  {
    // docs/adr/0004-crawl-with-dedicated-browser-profile.md
    files: [`{apps/extension,scripts}/**/*.{${JS},${TS}}`],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: restrictedSyntax(...cardmarketActionSelectors),
  },
);
