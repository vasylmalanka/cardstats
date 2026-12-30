import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changesGuardrails } from "./guardrails";

describe("changes to the checks themselves", () => {
  it.each([
    "eslint.config.js",
    "scripts/lint/import-boundaries.js",
    "tsconfig.base.json",
    "packages/core/tsconfig.portable.json",
    "vitest.config.ts",
    "package.json",
    "packages/core/package.json",
    ".githooks/pre-commit",
    ".github/workflows/ci.yml",
    ".github/actions/setup/action.yml",
    ".claude/settings.json",
    "scripts/ci/migrations.ts",
    "apps/api/migrations/0009_contract_old_prices.sql",
  ])("flags %s", (file) => {
    expect(changesGuardrails(["README.md", file])).toBe(true);
  });

  it("ignores ordinary work", () => {
    expect(
      changesGuardrails([
        "CLAUDE.md",
        "apps/api/src/api.ts",
        "apps/api/migrations/0009_prices.sql",
        "scripts/import-catalogue.ts",
        "docs/adr/0009-corrections-become-checks.md",
        ".github/pull_request_template.md",
      ]),
    ).toBe(false);
  });
});

describe("label-guardrails", () => {
  const label = (pulls: string) => {
    const dir = mkdtempSync(join(tmpdir(), "cardstats-label-"));
    writeFileSync(join(dir, "pulls"), pulls);
    writeFileSync(
      join(dir, "gh"),
      `#!/usr/bin/env bash
echo "$*" >> "${dir}/calls"
case "$*" in
  "pr list"*) cat "${dir}/pulls" ;;
  *pulls/7/files*) printf '[{"filename":"README.md"}]\\n[{"filename":"old.js","previous_filename":"eslint.config.js"}]\\n' ;;
  *pulls/8/files*) echo '[{"filename":"README.md"}]' ;;
  *pulls/9/files*) echo '[]' ;;
  *pulls/10/files*) echo '[{"path":"README.md"}]' ;;
esac
`,
    );
    chmodSync(join(dir, "gh"), 0o755);
    execFileSync("pnpm", ["exec", "tsx", "scripts/ci/label-guardrails.ts"], {
      stdio: "pipe",
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
    });
    return readFileSync(join(dir, "calls"), "utf8").split("\n");
  };

  it("labels only the open PRs that change a check", () => {
    const calls = label('[{"number":7},{"number":8},{"number":9}]');
    expect(calls).toContain("pr edit 7 --add-label guardrails-changed");
    expect(calls.filter((call) => call.startsWith("pr edit"))).toHaveLength(1);
  });

  it("fails when GitHub's answer isn't a list of PRs", () => {
    expect(() => label('{"message":"Bad credentials"}')).toThrow(/invalid open PRs/);
  });

  it("fails when a PR's files have an unexpected shape", () => {
    expect(() => label('[{"number":10}]')).toThrow(/invalid files of PR 10/);
  });
});
