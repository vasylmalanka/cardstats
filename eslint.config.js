import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/.wrangler/**"] },
  js.configs.recommended,
  {
    // The rule behind these is "Defensive TypeScript" in CLAUDE.md. Fix the code; don't disable them.
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }], // `as const` stays allowed
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/require-await": "off", // async test doubles have nothing to await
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
