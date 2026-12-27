import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// unit: pure in-process tests (run by `check`, `check:fast` and the pre-commit hook).
// smoke / e2e: hit deployed URLs, so they only run in the deploy and PR workflows.
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias: { "cloudflare:workers": fileURLToPath(new URL("tests/stubs/cloudflare-workers.ts", import.meta.url)) } },
        test: { name: "unit", include: ["{apps,packages,scripts}/**/*.test.ts", "tests/{access,eventually}.test.ts"] },
      },
      { test: { name: "smoke", include: ["tests/smoke.test.ts"], testTimeout: 90_000 } },
      { test: { name: "e2e", include: ["tests/e2e.test.ts"], testTimeout: 90_000 } },
    ],
  },
});
