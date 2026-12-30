import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { briefProblems } from "./pr-brief";

const print = (...args: string[]) =>
  spawnSync("node_modules/.bin/tsx", ["scripts/ci/fallback-pr-body.ts", ...args], { encoding: "utf8" });

describe("the description of a PR the agent didn't open", () => {
  it("is in the brief format", () => {
    const { stdout } = print("5", "claude/issue-5-stock");
    expect(briefProblems(stdout)).toEqual([]);
    expect(stdout).toContain("Closes #5");
    expect(stdout).toContain("claude/issue-5-stock");
  });

  it.each([[["5"]], [["abc", "claude/issue-5-stock"]], [["0", "claude/issue-0-stock"]]])("isn't written for %j", (args) => {
    const { status, stderr } = print(...args);
    expect(status).toBe(1);
    expect(stderr).toContain("usage: fallback-pr-body.ts <issue> <branch>");
  });
});
