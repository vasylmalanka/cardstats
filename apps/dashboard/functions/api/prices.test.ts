import type { PrivateApi } from "@cardstats/core";
import { describe, expect, it } from "vitest";
import { onRequestGet } from "./prices";

const point = { day: "2026-12-30", avgCents: 120, lowCents: null, avg7Cents: 110 };
const prices = (query: string, priceHistory: PrivateApi["priceHistory"] = async () => [point]) =>
  onRequestGet({ env: { API: { priceHistory } }, request: new Request(`https://dashboard.test/api/prices${query}`) });

describe("dashboard /api/prices", () => {
  it("returns the product's price history", async () => {
    const asked: number[] = [];
    const res = await prices("?product=690368", async (idProduct) => {
      asked.push(idProduct);
      return [point];
    });
    expect(await res.json()).toEqual([point]);
    expect(asked).toEqual([690368]);
  });
  it.each(["", "?product=", "?product=0", "?product=1.5", "?product=zoro"])("400s for %j", async (query) => {
    expect((await prices(query)).status).toBe(400);
  });
  it("502s when the API is unreachable or sends an impossible price", async () => {
    expect((await prices("?product=1", () => Promise.reject(new Error("down")))).status).toBe(502);
    expect((await prices("?product=1", async () => [{ ...point, avgCents: -1 }])).status).toBe(502);
  });
});
