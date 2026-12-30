import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["{apps,packages,scripts}/**/*.test.ts", "tests/{access,eventually}.test.ts"] } },
      { test: { name: "smoke", include: ["tests/smoke.test.ts"], testTimeout: 90_000 } },
      { test: { name: "e2e", include: ["tests/e2e.test.ts"], testTimeout: 90_000 } },
    ],
  },
});
