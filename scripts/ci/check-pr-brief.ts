import { execFileSync } from "node:child_process";
import { parseJson } from "@cardstats/core";
import { z } from "zod";
import { briefProblems } from "./pr-brief";

const DEPENDENCY_BOTS = ["app/dependabot", "app/renovate"];
const OpenPrsSchema = z.array(
  z.object({
    number: z.int().positive(),
    headRefName: z.string().min(1),
    body: z.string(),
    author: z.object({ login: z.string().min(1) }),
  }),
);

const requested = process.argv[2] ?? "";
if (!/^[1-9]\d*$/.test(requested)) {
  console.error("usage: check-pr-brief.ts <PR or issue number>");
  process.exit(1);
}

const answer = execFileSync(
  "gh",
  ["pr", "list", "--state", "open", "--limit", "100", "--json", "number,headRefName,body,author"],
  { encoding: "utf8" },
);
const prs = parseJson(OpenPrsSchema, answer, "open PRs").filter(
  ({ number, headRefName }) => String(number) === requested || headRefName.startsWith(`claude/issue-${requested}-`),
);
if (prs.length === 0) console.log(`No open PR for ${requested}.`);

const problems = prs
  .filter(({ author }) => !DEPENDENCY_BOTS.includes(author.login))
  .flatMap(({ number, body }) => briefProblems(body).map((problem) => `PR ${number}: ${problem}`));
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
