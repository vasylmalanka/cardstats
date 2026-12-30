import { execFileSync } from "node:child_process";
import { parseJson } from "@cardstats/core";
import { z } from "zod";
import { changesGuardrails } from "./guardrails";

const LABEL = "guardrails-changed";
const OpenPrsSchema = z.array(z.object({ number: z.int().positive() }));
const ChangedFilesSchema = z.array(
  z.object({ filename: z.string().min(1), previous_filename: z.string().min(1).nullish() }),
);

const gh = (...args: string[]) => execFileSync("gh", args, { encoding: "utf8" });

const openPrs = parseJson(OpenPrsSchema, gh("pr", "list", "--state", "open", "--limit", "100", "--json", "number"), "open PRs");
const changedFiles = (pr: number) =>
  gh(
    "api",
    "--paginate",
    `repos/{owner}/{repo}/pulls/${pr}/files`,
    "--jq",
    "[.[] | {filename, previous_filename}]",
  )
    .trim()
    .split("\n")
    .flatMap((page) => parseJson(ChangedFilesSchema, page, `files of PR ${pr}`))
    .flatMap((file) => (file.previous_filename ? [file.filename, file.previous_filename] : [file.filename]));

const toLabel = openPrs.filter(({ number }) => changesGuardrails(changedFiles(number)));
if (toLabel.length > 0) {
  gh("label", "create", LABEL, "--force", "--color", "fbca04", "--description", "Changes the checks themselves: review with care");
}
for (const { number } of toLabel) {
  gh("pr", "edit", String(number), "--add-label", LABEL);
  console.log(`labelled PR ${number}`);
}
