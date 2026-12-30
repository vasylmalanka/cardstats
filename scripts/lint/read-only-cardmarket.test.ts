import { describe, expect, it } from "vitest";
import { lintErrors, lintErrorsAbout } from "./lint";

const actionErrors = (file: string, code: string) => lintErrorsAbout("only read Cardmarket", file, code);

describe("read-only on Cardmarket", () => {
  it.each([
    ["apps/extension/src/a.ts", "export const f = (b: HTMLElement) => b.click();"],
    ["apps/extension/src/a.ts", "export const f = (b?: HTMLElement) => b?.click();"],
    ["apps/extension/src/a.ts", 'export const f = (b: HTMLElement) => b["click"]();'],
    ["apps/extension/src/a.ts", "export const f = (b: HTMLFormElement) => b.submit();"],
    ["apps/extension/src/a.ts", "export const f = (b: HTMLFormElement) => b.requestSubmit();"],
    ["apps/extension/src/a.ts", 'export const f = (b: HTMLElement) => b.dispatchEvent(new Event("click"));'],
    ["apps/extension/src/a.ts", 'export const f = () => dispatchEvent(new Event("submit"));'],
    ["apps/extension/src/a.tsx", "export const f = (b: HTMLElement) => b.click();"],
    ["scripts/crawl.mjs", 'export const f = (page) => page.click("#next");'],
    ["apps/extension/src/a.js", "export const f = (b) => b.click();"],
    ["scripts/crawl.ts", 'export const f = (page: { click(s: string): void }) => page.click("#next");'],
  ])("rejects in %s: %s", async (file, code) => {
    expect(await actionErrors(file, code)).toHaveLength(1);
  });

  it("allows listening for the Owner's clicks", async () => {
    const code = 'export const f = (b: HTMLElement) => b.addEventListener("click", () => console.log("clicked"));';
    expect(await actionErrors("apps/extension/src/a.ts", code)).toEqual([]);
  });

  it.each(["apps/extension/src/a.test.ts", "scripts/crawl.test.ts"])(
    "lets %s simulate the Owner's clicks on saved pages",
    async (file) => {
      expect(await actionErrors(file, "export const f = (b: HTMLElement) => b.click();")).toEqual([]);
    },
  );

  it("still rejects unproven types in the extension", async () => {
    expect(await lintErrors("apps/extension/src/a.ts", "export type Row = unknown;")).toHaveLength(1);
  });
});
