import { execFileSync } from "node:child_process";

export function remoteD1(script: string): (...args: string[]) => string {
  const [dbName, config] = process.argv.slice(2);
  if (!dbName || !config) throw new Error(`usage: ${script} <database-name> <wrangler-config>`);
  return (...args) =>
    execFileSync("pnpm", ["exec", "wrangler", "d1", "execute", dbName, "--remote", "--config", config, ...args], {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    });
}
