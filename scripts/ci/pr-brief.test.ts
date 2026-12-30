import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { briefProblems } from "./pr-brief";

const brief = ({
  what = "The dashboard shows your Stock.",
  architecture = "```mermaid\nflowchart LR\n  Dashboard --> API\n```",
  decisions = "- **Prices are whole cents.** The page formats them.",
  risk = "Low. Reverting restores the old page.",
  extra = "",
  details = "<details>\n<summary>Details for agents</summary>\n\n## Evidence\n\n200 tests pass.\n\n</details>",
} = {}) => `Closes #5

## What changes

${what}

## Architecture

${architecture}

## Decisions

${decisions}

## Merge risk

${risk}
${extra}
${details}

🤖 Generated with Claude Code`;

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

describe("the details for agents", () => {
  const collapsed = (content: string) => `<details>\n<summary>Details for agents</summary>\n${content}\n</details>`;

  it("may hold any sections, decisions and nested details", () => {
    const details = collapsed("## Decisions\n\n- 1\n- 2\n- 3\n- 4\n\n<details>\n<summary>Log</summary>\n\n## Output\n\n</details>\n\n## More");
    expect(briefProblems(brief({ details }))).toEqual([]);
  });

  it.each([
    ["missing", ""],
    ["empty", collapsed("")],
    ["never closed", "<details>\n<summary>Details for agents</summary>\n\n200 tests pass."],
    ["open by default", collapsed("200 tests pass.").replace("<details>", "<details open>")],
    ["under another name", collapsed("200 tests pass.").replace("Details for agents", "More")],
  ])("are asked for when %s", (_, details) => {
    expect(briefProblems(brief({ details }))).toEqual([expect.stringContaining('collapsed "Details for agents" section is missing')]);
  });

  it("hide only what is inside them", () => {
    const details = `${collapsed("200 tests pass.")}\n\n## Evidence\n\n<details>\n<summary>Log</summary>\n\nok\n\n</details>`;
    expect(briefProblems(brief({ details }))).toEqual([expect.stringContaining('"## Evidence" is not part of the brief')]);
  });
});

describe("the visible decisions", () => {
  it("allows three", () => {
    expect(briefProblems(brief({ decisions: "- One\n  - part of one\n- Two\n- Three" }))).toEqual([]);
  });

  it.each([
    ["bullets", "- One\n- Two\n- Three\n- Four"],
    ["numbers", "1. One\n2. Two\n3. Three\n4. Four"],
  ])("rejects a fourth, listed with %s", (_, decisions) => {
    expect(briefProblems(brief({ decisions }))).toEqual([expect.stringContaining("4 decisions are visible, the limit is 3")]);
  });
});

describe("the length of the visible part", () => {
  const visibleLength = (what: string) => brief({ what, details: "" }).trim().length;
  const longest = "x".repeat(1500 - visibleLength(""));

  it("may be 1,500 characters, however long the details are", () => {
    const details = `<details>\n<summary>Details for agents</summary>\n${"y".repeat(5000)}\n</details>`;
    expect(briefProblems(brief({ what: longest, details }))).toEqual([]);
  });

  it("may not be longer", () => {
    expect(briefProblems(brief({ what: `${longest}xx` }))).toEqual([
      expect.stringMatching(/visible part has 150\d characters, the limit is 1500/),
    ]);
  });
});

describe("the PR template", () => {
  it("only needs its sections filled in", () => {
    const filled = readFileSync(".github/pull_request_template.md", "utf8")
      .replaceAll(/^(## .+|<summary>.+)$/gm, "$1\n\nText.");
    expect(briefProblems(filled)).toEqual([]);
  });

  it("fails while it is unfilled", () => {
    expect(briefProblems(readFileSync(".github/pull_request_template.md", "utf8"))).toHaveLength(5);
  });
});
