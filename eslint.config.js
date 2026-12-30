import { existsSync } from "node:fs";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { importBoundaries } from "./scripts/lint/import-boundaries.js";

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

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.wrangler/**"] },
  js.configs.recommended,
  {
    files: ["**/*.{js,ts}"],
    plugins: { cardstats: { rules: { "only-adr-comments": onlyAdrComments, "import-boundaries": importBoundaries } } },
    linterOptions: { noInlineConfig: true },
    rules: { "cardstats/only-adr-comments": "error", "cardstats/import-boundaries": "error" },
  },
  {
    // docs/adr/0006-typescript-monorepo.md
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/require-await": "off",
      "no-restricted-syntax": [
        "error",
        { selector: "TSUnknownKeyword", message: "Give it its real type. For outside data, parse it with a zod schema." },
        {
          selector: "CallExpression[callee.property.name=/^(first|all|raw|run|json)$/][typeArguments]",
          message: "This type argument is an unchecked claim. Drop it and parse the result with a zod schema.",
        },
      ],
    },
  },
);
