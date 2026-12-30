import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { forbiddenComments } from "./comments";

const ADR = "docs/adr/0002-cloudflare-hosting.md";

describe("comments outside TypeScript, which lint covers", () => {
  it.each([
    ["a.sh", "# explains"],
    ["a.sh", "run # explains"],
    ["a.yml", "  key: value # explains"],
    ["a.sql", "SELECT 1; -- explains"],
    ["a.html", "<!-- explains -->"],
    ["a.html", "  // explains"],
    ["a.sh", "# docs/adr/9999-missing.md"],
    ["a.sh", `# see ${ADR}`],
  ])("rejects %s: %s", (file, line) => {
    expect(forbiddenComments(file, line)).toHaveLength(1);
  });

  it.each([
    ["a.sh", "#!/usr/bin/env bash"],
    ["a.sh", `# ${ADR}`],
    ["a.sql", `-- ${ADR}`],
    ["a.sh", 'echo "issue #$ISSUE"'],
    ["a.html", '<a href="https://example.test">'],
  ])("allows %s: %s", (file, line) => {
    expect(forbiddenComments(file, line)).toEqual([]);
  });

  it("finds none in the repo", () => {
    const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).trim().split("\n").filter(existsSync);
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap((file) => forbiddenComments(file, readFileSync(file, "utf8")))).toEqual([]);
  });
});
