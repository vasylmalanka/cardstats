import { type Article, type PrivateApi } from "@cardstats/core";
import { describe, expect, it } from "vitest";
import { onRequestGet } from "./stock";

const article: Article = {
  articleId: 7,
  idProduct: 100,
  condition: "NM",
  language: "English",
  finish: "normal",
  quantity: 3,
  priceCents: 250,
};
const stockWhen = (stock: PrivateApi["stock"]) =>
  onRequestGet({
    env: { API: { stock, catalogueSummary: () => Promise.reject(new Error("unused")), rebuildStock: () => Promise.resolve() } },
  });

describe("dashboard /api/stock", () => {
  it("reads the stock over the service binding, sending no token", async () => {
    expect(await (await stockWhen(async () => [article])).json()).toEqual([article]);
  });
  it("502s when the API is unreachable or sends an impossible article", async () => {
    expect((await stockWhen(() => Promise.reject(new Error("down")))).status).toBe(502);
    expect((await stockWhen(async () => [{ ...article, quantity: 0 }])).status).toBe(502);
  });
});
