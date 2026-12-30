import { basename } from "node:path";
import { isContractMigration } from "./migrations";

const GUARDRAILS = [
  /^eslint\.config\.js$/,
  /^vitest\.config\.ts$/,
  /(^|\/)tsconfig[^/]*\.json$/,
  /(^|\/)package\.json$/,
  /^scripts\/(ci|lint)\//,
  /^\.github\/(workflows|actions)\//,
  /^\.(githooks|claude)\//,
];

export function changesGuardrails(files: string[]): boolean {
  return files.some((file) => GUARDRAILS.some((pattern) => pattern.test(file)) || isContractMigration(basename(file)));
}
