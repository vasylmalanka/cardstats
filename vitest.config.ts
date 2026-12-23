import { defineConfig } from "vitest/config";

// unit: pure in-process tests (run by `check`, `check:fast` and the pre-commit hook).
// smoke / e2e: hit deployed URLs, so they only run in the deploy and PR workflows.
export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["{apps,packages,scripts}/**/*.test.ts"] } },
      { test: { name: "smoke", include: ["tests/smoke.test.ts"] } },
      { test: { name: "e2e", include: ["tests/e2e.test.ts"] } },
    ],
  },
});
