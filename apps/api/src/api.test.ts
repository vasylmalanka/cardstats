import { readFileSync, readdirSync } from "node:fs";
import { ArticleSchema, GAME, REFRESHED_KEY, parseEvent, priceImportSql, type PriceSnapshot } from "@cardstats/core";
import { z } from "zod";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getPlatformProxy, type PlatformProxy } from "wrangler";
import { catalogueSummary, handleRequest, priceHistory, rebuildStock, searchProducts, stock, storage, type Env } from "./api";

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

const listed = {
  type: "CardListed",
  occurredAt: "2026-12-30T10:00:00Z",
  articleId: 7,
  idProduct: 100,
  condition: "NM",
  language: "English",
  finish: "normal",
  quantity: 3,
  priceCents: 250,
};
const post = (body: object | string, token: string | null = TOKEN) =>
  handleRequest(
    new Request("https://api.test/events", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers: token ? { authorization: `Bearer ${token}` } : {},
    }),
    env(),
  );
const storedEvents = async () =>
  z
    .array(z.object({ body: z.string() }))
    .parse((await proxy.env.DB.prepare("SELECT body FROM events ORDER BY id").all()).results)
    .map(({ body }) => parseEvent(body));
const stockBody = async () => z.array(ArticleSchema).parse(await (await get("/stock", TOKEN)).json());

describe("POST /events", () => {
  it("appends the event and answers 201", async () => {
    const res = await post(listed);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 1 });
    expect(await storedEvents()).toEqual([listed]);
  });
  it("401s without the token and stores nothing", async () => {
    expect((await post(listed, null)).status).toBe(401);
    expect(await storedEvents()).toEqual([]);
  });
  it.each([
    ["malformed JSON", "{", "not JSON"],
    ["an unknown type", { ...listed, type: "CardBurnt" }, "type"],
    ["a missing field", { ...listed, priceCents: undefined }, "priceCents"],
    ["a wrong-type field", { ...listed, quantity: "3" }, "quantity"],
    ["a price change for an article not in stock", { type: "PriceChanged", occurredAt: listed.occurredAt, articleId: 9, priceCents: 1 }, "article 9 is not in stock"],
  ])("answers 400 with the reason for %s, and stores nothing", async (_, body, reason) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(z.object({ error: z.string() }).parse(await res.json()).error).toContain(reason);
    expect(await storedEvents()).toEqual([]);
  });
  it("answers 400 when the article is already listed", async () => {
    await post(listed);
    const res = await post(listed);
    expect(res.status).toBe(400);
    expect(await storedEvents()).toHaveLength(1);
  });
  it("has no way to change or remove an event", async () => {
    await post(listed);
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      for (const path of ["/events", "/events/1"]) {
        const res = await handleRequest(
          new Request(`https://api.test${path}`, { method, headers: { authorization: `Bearer ${TOKEN}` } }),
          env(),
        );
        expect(res.status).toBe(404);
      }
    }
    expect(await storedEvents()).toEqual([listed]);
  });
});

describe("Stock projection", () => {
  const sold = { type: "CardSold", occurredAt: listed.occurredAt, articleId: 7, quantity: 1, priceCents: 250 };
  const repriced = { type: "PriceChanged", occurredAt: listed.occurredAt, articleId: 7, priceCents: 300 };

  it("is empty before any event, and needs the token", async () => {
    expect(await stockBody()).toEqual([]);
    expect((await get("/stock")).status).toBe(401);
  });
  it("follows the events", async () => {
    await post(listed);
    await post({ ...listed, articleId: 8 });
    await post(sold);
    await post(repriced);
    await post({ type: "ListingRemoved", occurredAt: listed.occurredAt, articleId: 8 });
    expect(await stockBody()).toEqual([
      {
        articleId: 7,
        idProduct: 100,
        condition: "NM",
        language: "English",
        finish: "normal",
        quantity: 2,
        priceCents: 300,
      },
    ]);
  });
  it("is the same after dropping it and rebuilding it from the events", async () => {
    for (const event of [listed, { ...listed, articleId: 8 }, sold, repriced]) await post(event);
    const before = await stockBody();
    await proxy.env.DB.prepare("DELETE FROM stock_articles").run();
    expect(await stockBody()).toEqual([]);
    await rebuildStock(env());
    expect(await stockBody()).toEqual(before);
  });
  it("fails rather than hide a stored event it cannot read", async () => {
    await proxy.env.DB.prepare("INSERT INTO events (type, occurred_at, recorded_at, body) VALUES ('x', 'x', 'x', '{}')").run();
    await expect(rebuildStock(env())).rejects.toThrow("stored event");
  });
  it("fails rather than show a row that isn't an article", async () => {
    await proxy.env.DB.prepare("INSERT INTO stock_articles VALUES (1, 1, 'NM', 'English', 'normal', 0, 100)").run();
    await expect(stock(env())).rejects.toThrow("quantity");
  });
});

const runSql = async (sql: string) => {
  for (const line of sql.trimEnd().split("\n")) await proxy.env.DB.prepare(line).run();
};
const snapshot = (day: string, avgCents: number | null): PriceSnapshot => ({
  day,
  prices: [
    { idProduct: 1, avgCents, lowCents: 50, avg7Cents: 110 },
    { idProduct: 2, avgCents: 999, lowCents: 999, avg7Cents: 999 },
  ],
});

describe("price history", () => {
  it("returns one product's prices by day, with missing prices still missing", async () => {
    await runSql(priceImportSql(snapshot("2026-12-31", null)));
    await runSql(priceImportSql(snapshot("2026-12-30", 120)));
    expect(await priceHistory(env(), 1)).toEqual([
      { day: "2026-12-30", avgCents: 120, lowCents: 50, avg7Cents: 110 },
      { day: "2026-12-31", avgCents: null, lowCents: 50, avg7Cents: 110 },
    ]);
    expect(await priceHistory(env(), 3)).toEqual([]);
  });
  it("keeps a stored day as it is when the day is imported again", async () => {
    await runSql(priceImportSql(snapshot("2026-12-30", 120)));
    await runSql(priceImportSql(snapshot("2026-12-30", 777)));
    expect(await priceHistory(env(), 1)).toEqual([{ day: "2026-12-30", avgCents: 120, lowCents: 50, avg7Cents: 110 }]);
  });
  it("fails rather than show a price that isn't whole cents", async () => {
    await proxy.env.DB.prepare("INSERT INTO prices VALUES (1, '2026-12-30', 1.5, 1, 1)").run();
    await expect(priceHistory(env(), 1)).rejects.toThrow("avgCents");
  });
});

describe("product search", () => {
  const names = (matches: { name: string }[]) => matches.map(({ name }) => name);

  it("finds this game's products by any part of the name, ignoring case", async () => {
    const add = proxy.env.DB.prepare("INSERT INTO products VALUES (?, ?, ?, 1, 'c', 1, 1, '2022-12-28 22:11:43')");
    await proxy.env.DB.batch([
      add.bind(GAME, 1, "Roronoa Zoro (OP01-001)"),
      add.bind(GAME, 2, "Usopp (OP01-004)"),
      add.bind(GAME, 3, "100% Nami_"),
      add.bind("another game", 4, "Zoro"),
    ]);
    expect(await searchProducts(env(), "zoro")).toEqual([{ idProduct: 1, name: "Roronoa Zoro (OP01-001)" }]);
    expect(names(await searchProducts(env(), "op01"))).toEqual(["Roronoa Zoro (OP01-001)", "Usopp (OP01-004)"]);
    expect(names(await searchProducts(env(), "%"))).toEqual(["100% Nami_"]);
    expect(await searchProducts(env(), "kaido")).toEqual([]);
  });
});

describe("storage", () => {
  it("reports the database's real size", async () => {
    const { usedBytes, level } = await storage(env());
    expect(usedBytes).toBeGreaterThan(0);
    expect(level).toBe("ok");
  });
});
