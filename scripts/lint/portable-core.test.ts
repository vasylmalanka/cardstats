import ts from "typescript";
import { describe, expect, it } from "vitest";
import { lintErrors, lintErrorsAbout } from "./lint";

const portabilityErrors = (file: string, code: string) => lintErrorsAbout("core uses no platform APIs", file, code);

describe("portable core", () => {
  it.each([
    'export { readFileSync } from "node:fs";',
    'export { readFileSync } from "fs";',
    'export { WorkerEntrypoint } from "cloudflare:workers";',
    "export type Db = D1Database;",
    "export const page = () => fetch('https://example.test');",
    "export const page = () => globalThis.fetch('https://example.test');",
    "export const tabs = () => chrome.tabs;",
    "export const title = () => document.title;",
    "export const env = () => process.env;",
    "export const log = () => console.log('x');",
    "export type Store = KVNamespace;",
    "export const fs = () => import('node:fs');",
  ])("rejects in core: %s", async (code) => {
    expect(await portabilityErrors("packages/core/src/a.ts", code)).toHaveLength(1);
  });

  it("allows plain JavaScript and zod in core", async () => {
    const code = 'export { z } from "zod"; export const today = () => new Date(Math.max(0, 1)).toISOString();';
    expect(await portabilityErrors("packages/core/src/a.ts", code)).toEqual([]);
  });

  it("allows platform features outside core", async () => {
    const code = 'export { readFileSync } from "node:fs"; export const page = () => fetch("https://example.test");';
    expect(await portabilityErrors("scripts/a.ts", code)).toEqual([]);
  });

  it("still rejects unproven types in core", async () => {
    expect(await lintErrors("packages/core/src/a.ts", "export type Row = unknown;")).toHaveLength(1);
  });

  it("compiles core without the types of any platform", () => {
    const config = ts.getParsedCommandLineOfConfigFile("packages/core/tsconfig.portable.json", {}, {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: ({ messageText }) => {
        throw new Error(ts.flattenDiagnosticMessageText(messageText, "\n"));
      },
    });
    if (!config) throw new Error("no portable compiler settings for core");
    expect(config.fileNames.map((file) => file.split("/").at(-1))).toContain("index.ts");
    expect(config.options.types).toEqual([]);
    expect(config.options.lib).toEqual(["lib.es2022.d.ts"]);
  });
});
