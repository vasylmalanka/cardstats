import { describe, expect, it } from "vitest";
import { briefProblems } from "./pr-brief";

const brief = ({
  what = "The dashboard shows your Stock.",
  architecture = "```mermaid\nflowchart LR\n  Dashboard --> API\n```",
  decisions = "- **Prices are whole cents.** The page formats them.",
  risk = "Low. Reverting restores the old page.",
  extra = "",
} = {}) => `Closes #5

## What changes

${what}

## Architecture

${architecture}

## Decisions

${decisions}

## Merge risk

${risk}
${extra}`;

describe("the visible sections of a PR description", () => {
  it("accepts a complete brief", () => {
    expect(briefProblems(brief())).toEqual([]);
  });

  it("accepts the line endings GitHub's editor saves", () => {
    expect(briefProblems(brief().replaceAll("\n", "\r\n"))).toEqual([]);
  });

  it.each([
    ["What changes", { what: "" }],
    ["Architecture", { architecture: "" }],
    ["Decisions", { decisions: "" }],
    ["Merge risk", { risk: "" }],
  ])("asks for %s when it is empty", (section, parts) => {
    expect(briefProblems(brief(parts))).toEqual([expect.stringContaining(`"## ${section}" is missing or empty`)]);
  });

  it("asks for every section when the description is empty", () => {
    expect(briefProblems("").filter((problem) => problem.includes("is missing or empty"))).toHaveLength(4);
  });

  it("rejects any other section", () => {
    expect(briefProblems(brief({ extra: "\n## Evidence\n\n200 tests pass.\n" }))).toEqual([
      expect.stringContaining('"## Evidence" is not part of the brief'),
    ]);
  });

  it("doesn't take a line inside a code block for a section", () => {
    expect(briefProblems(brief({ architecture: "```text\n# api\n## worker\n```" }))).toEqual([]);
  });
});
