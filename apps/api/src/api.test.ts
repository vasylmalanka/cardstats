import { readFileSync, readdirSync } from "node:fs";
import { GAME, REFRESHED_KEY } from "@cardstats/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getPlatformProxy, type PlatformProxy } from "wrangler";
import { catalogueSummary, handleRequest, type Env } from "./api";

// Runs against a real, in-memory D1 with the real migrations, so the SQL and the schema are tested too.
const MIGRATIONS = "apps/api/migrations";
const TOKEN = "owner-token";
let proxy: PlatformProxy<Pick<Env, "DB">>;

beforeEach(async () => {
  proxy = await getPlatformProxy({ configPath: "apps/api/wrangler.jsonc", persist: false });
  for (const file of readdirSync(MIGRATIONS).sort()) {
    const sql = readFileSync(`${MIGRATIONS}/${file}`, "utf8").replaceAll(/--.*$/gm, "");
    for (const statement of sql.split(";").filter((s) => s.trim())) await proxy.env.DB.prepare(statement).run();
  }
}, 30_000);
afterEach(() => proxy.dispose());

const env = (): Env => ({ DB: proxy.env.DB, API_TOKEN: TOKEN });
const get = (path: string, token?: string) =>
  handleRequest(
    new Request(`https://api.test${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : {}),
    env(),
  );

describe("GET /health", () => {
  it("returns ok with the row read from D1", async () => {
    const res = await get("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", db: "1" });
  });
  it("returns 503 when the row is missing or the database fails", async () => {
    await proxy.env.DB.prepare("DELETE FROM meta").run();
    expect((await get("/health")).status).toBe(503);
    await proxy.env.DB.prepare("DROP TABLE meta").run();
    expect((await get("/health")).status).toBe(503);
  });
});

describe("owner-only access", () => {
  it("401s without the token or with a wrong one, even on paths that don't exist", async () => {
    const res = await get("/nope");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe("Bearer");
    expect((await get("/nope", "wrong")).status).toBe(401);
    expect((await get("/auth/check")).status).toBe(401);
  });
  it("lets the token through", async () => {
    expect((await get("/auth/check", TOKEN)).status).toBe(200);
    expect((await get("/nope", TOKEN)).status).toBe(404);
  });
});

describe("catalogue summary", () => {
  it("reports no refresh yet on an empty database", async () => {
    expect(await catalogueSummary(env())).toEqual({ count: 0, refreshedAt: null });
  });
  it("counts this game only, and answers HTTP callers only with the token", async () => {
    const { DB } = proxy.env;
    const add = DB.prepare("INSERT INTO products VALUES (?, ?, 'n', 1, 'c', 1, 1, '2022-12-28 22:11:43')");
    await DB.batch([
      add.bind(GAME, 1),
      add.bind(GAME, 2),
      add.bind("another game", 1),
      DB.prepare("INSERT INTO meta (key, value) VALUES (?, '2026-12-28T04:00:00.000Z')").bind(REFRESHED_KEY),
    ]);
    const summary = { count: 2, refreshedAt: "2026-12-28T04:00:00.000Z" };
    expect(await catalogueSummary(env())).toEqual(summary);
    expect((await get("/catalogue")).status).toBe(401);
    expect(await (await get("/catalogue", TOKEN)).json()).toEqual(summary);
  });
  it("fails rather than report a refresh time that isn't a time", async () => {
    await proxy.env.DB.prepare("INSERT INTO meta (key, value) VALUES (?, 'soon')").bind(REFRESHED_KEY).run();
    await expect(catalogueSummary(env())).rejects.toThrow("refreshedAt");
  });
});
