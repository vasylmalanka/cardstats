import { describe, expect, it } from "vitest";
import { lintErrorsAbout } from "./lint";

const boundaryErrors = (file: string, code: string) => lintErrorsAbout("cardstats/import-boundaries", file, code);

describe("import boundaries", () => {
  it.each([
    ["packages/core/src/a.ts", 'export * from "../../../apps/api/src/auth";', "core imports nothing"],
    ["packages/core/src/a.ts", 'export * from "@cardstats/core";', "core imports nothing"],
    ["packages/core/src/a.ts", 'export * from "@cardstats/api";', "core imports nothing"],
    ["apps/dashboard/functions/a.ts", 'export { isAuthorized } from "../../api/src/auth";', "@cardstats/core"],
    ["apps/dashboard/functions/a.ts", 'import type { Env } from "../../api/src/api"; export type E = Env;', "@cardstats/core"],
    ["apps/dashboard/functions/a.ts", 'export type E = import("../../api/src/api").Env;', "@cardstats/core"],
    ["apps/dashboard/functions/a.ts", 'export const load = () => import("../../api/src/api");', "@cardstats/core"],
    ["apps/extension/src/a.ts", 'export * from "@cardstats/api";', "@cardstats/core"],
    ["apps/extension/src/a.ts", 'import "../../../scripts/import-catalogue";', "@cardstats/core"],
    ["scripts/a.ts", 'export * from "../apps/api/src/auth";', "@cardstats/core"],
    ["scripts/a.ts", 'export * from "../tests/access";', "@cardstats/core"],
    ["tests/a.ts", 'export * from "../scripts/ci/comments";', "@cardstats/core"],
    ["apps/api/src/a.ts", 'export * from "@cardstats/core/src/parse";', "index"],
    ["apps/api/src/a.ts", 'export * from "../../../packages/core/src/parse";', "index"],
    ["apps/dashboard/src/a.tsx", 'export * from "../../api/src/auth";', "@cardstats/core"],
    ["scripts/a.mjs", 'export * from "../apps/api/src/auth.js";', "@cardstats/core"],
    ["apps/api/src/a.js", 'export * from "../../dashboard/functions/api/health";', "@cardstats/core"],
  ])("rejects, in %s: %s", async (file, code, fix) => {
    expect(await boundaryErrors(file, code)).toEqual([expect.stringContaining(fix)]);
  });

  it.each([
    ["packages/core/src/a.ts", 'export * from "./parse"; export { z } from "zod";'],
    ["apps/api/src/deep/a.ts", 'export * from "../auth";'],
    ["apps/api/src/a.ts", 'export * from "@cardstats/core";'],
    ["scripts/ci/a.ts", 'export * from "@cardstats/core"; export * from "../lint/lint";'],
    ["tests/a.ts", 'export * from "@cardstats/core"; export * from "./access";'],
  ])("allows, in %s: %s", async (file, code) => {
    expect(await boundaryErrors(file, code)).toEqual([]);
  });
});
