import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseJson } from "@cardstats/core";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

// Runs lib.sh in a throwaway repo against a fake `pnpm exec wrangler` that keeps its databases in a file.
const FAKE_PNPM = `#!/usr/bin/env bash
shift 2
echo "$*" >> "$FAKE_STATE/calls"
case "$1 $2" in
  "d1 list")
    [[ -z "\${FAKE_AUTH_ERROR:-}" ]] || { echo "Authentication error" >&2; exit 1; }
    cat "$FAKE_STATE/databases" ;;
  "d1 create") echo "[{\\"name\\":\\"$3\\",\\"uuid\\":\\"new-id\\"}]" > "$FAKE_STATE/databases" ;;
esac
`;

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "cardstats-lib-"));
  mkdirSync(join(root, "bin"));
  mkdirSync(join(root, "apps/api"), { recursive: true });
  cpSync("scripts/ci/lib.sh", join(root, "lib.sh"));
  cpSync("apps/api/wrangler.jsonc", join(root, "apps/api/wrangler.jsonc"));
  writeFileSync(join(root, "bin/pnpm"), FAKE_PNPM);
  chmodSync(join(root, "bin/pnpm"), 0o755);
  writeFileSync(join(root, "databases"), "[]");
  writeFileSync(join(root, "calls"), "");
  execFileSync("git", ["init", "-q"], { cwd: root });
});

const run = (script: string, env: Record<string, string> = {}) =>
  execFileSync("bash", ["-c", `source ./lib.sh; ${script}`], {
    cwd: root,
    encoding: "utf8",
    stdio: "pipe",
    env: {
      ...process.env,
      PATH: `${join(root, "bin")}:${process.env.PATH}`,
      FAKE_STATE: root,
      CLOUDFLARE_ACCOUNT_ID: "account",
      CLOUDFLARE_API_TOKEN: "token",
      ...env,
    },
  });
const calls = () => readFileSync(join(root, "calls"), "utf8");
const deployConfig = () => readFileSync(join(root, "apps/api/wrangler.deploy.jsonc"), "utf8");

describe("prepare_api_config", () => {
  it("creates the database in Western Europe on the first run and uses its id", () => {
    run("prepare_api_config");
    expect(calls()).toContain("d1 create cardstats-db-eu --location weur");
    expect(deployConfig()).toContain('"database_id": "new-id"');
  });

  it("reuses an existing database", () => {
    writeFileSync(join(root, "databases"), '[{"name":"cardstats-db-eu","uuid":"old-id"}]');
    run("prepare_api_config");
    expect(calls()).not.toContain("d1 create");
    expect(deployConfig()).toContain('"database_id": "old-id"');
  });

  it("shows the Cloudflare error instead of creating a database when the lookup fails", () => {
    expect(() => run("prepare_api_config", { FAKE_AUTH_ERROR: "1" })).toThrow(/Authentication error/);
    expect(calls()).not.toContain("d1 create");
  });

  it("keeps previews away from the production API and database", () => {
    writeFileSync(join(root, "databases"), '[{"name":"cardstats-db-eu","uuid":"production-id"}]');
    run("use_preview; prepare_api_config");
    expect(calls()).toContain("d1 create cardstats-db-eu-preview --location weur");
    expect(deployConfig()).toContain('"name": "cardstats-api-preview"');
    expect(deployConfig()).toContain('"database_name": "cardstats-db-eu-preview"');
    expect(deployConfig()).not.toContain("production-id");
  });
});

it("binds preview dashboards to the preview API", () => {
  const services = z.tuple([z.object({ service: z.string() })]);
  const config = parseJson(
    z.object({ services, env: z.object({ preview: z.object({ services }) }) }),
    readFileSync("apps/dashboard/wrangler.jsonc", "utf8"),
    "dashboard config",
  );
  expect(config.services[0].service).toBe("cardstats-api");
  expect(config.env.preview.services[0].service).toBe("cardstats-api-preview");
});
