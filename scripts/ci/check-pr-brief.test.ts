import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const GOOD = `## What changes

The dashboard shows your Stock.

## Architecture

No change to how the parts connect.

## Decisions

None you might want to reverse.

## Merge risk

Low.

<details>
<summary>Details for agents</summary>

200 tests pass.

</details>`;

const pr = (number: number, headRefName: string, body: string, login = "app/claude") => ({
  number,
  headRefName,
  body,
  author: { login },
});

function check(number: string, answer: { number: number }[]) {
  const dir = mkdtempSync(join(tmpdir(), "cardstats-brief-"));
  writeFileSync(join(dir, "pulls"), JSON.stringify(answer));
  writeFileSync(join(dir, "gh"), `#!/usr/bin/env bash\n[[ "$1 $2" == "pr list" ]] && cat "${dir}/pulls"\n`);
  chmodSync(join(dir, "gh"), 0o755);
  const { status, stdout, stderr } = spawnSync("node_modules/.bin/tsx", ["scripts/ci/check-pr-brief.ts", number], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
  });
  return { status, output: stdout + stderr };
}

describe("check-pr-brief", () => {
  it("passes a PR in the brief format", () => {
    expect(check("7", [pr(7, "claude/issue-5-stock", GOOD)]).status).toBe(0);
  });

  it("fails a PR that breaks the format and says what to fix", () => {
    const { status, output } = check("7", [pr(7, "claude/issue-5-stock", GOOD.replace("Low.", ""))]);
    expect(status).toBe(1);
    expect(output).toContain('PR 7: "## Merge risk" is missing or empty');
  });

  it("finds the PR of an issue by its branch", () => {
    const { status, output } = check("5", [pr(7, "claude/issue-5-stock", ""), pr(8, "claude/issue-55-prices", "")]);
    expect(status).toBe(1);
    expect(output).toContain("PR 7:");
    expect(output).not.toContain("PR 8:");
  });

  it("passes when the issue has no open PR", () => {
    expect(check("5", [pr(8, "claude/issue-55-prices", "")])).toEqual({ status: 0, output: "No open PR for 5.\n" });
  });

  it("leaves dependency updates alone", () => {
    expect(check("7", [pr(7, "dependabot/npm/zod", "Bumps zod.", "app/dependabot")]).status).toBe(0);
  });

  it.each(["", "abc", "0"])("refuses %j as a number", (number) => {
    const { status, output } = check(number, []);
    expect(status).toBe(1);
    expect(output).toContain("usage: check-pr-brief.ts <PR or issue number>");
  });

  it("fails when GitHub's answer has an unexpected shape", () => {
    const { status, output } = check("7", [{ number: 7 }]);
    expect(status).toBe(1);
    expect(output).toContain("invalid open PRs");
  });
});
