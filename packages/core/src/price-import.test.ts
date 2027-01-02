import { describe, expect, it } from "vitest";
import type { PriceSnapshot } from "./price-guide";
import { parsePriceStore, planPriceImport, priceImportSql } from "./price-import";

const price = (idProduct: number) => ({ idProduct, avgCents: 129, lowCents: null, avg7Cents: 115 });
const snapshot = (count: number, day = "2026-12-30"): PriceSnapshot => ({
  day,
  prices: Array.from({ length: count }, (_, i) => price(i + 1)),
});

describe("planPriceImport", () => {
  it("imports a day that isn't stored yet", () => {
    expect(planPriceImport(snapshot(10), { products: 10, lastDay: null })).toBe("import");
    expect(planPriceImport(snapshot(10), { products: 10, lastDay: "2026-12-29" })).toBe("import");
  });
  it("skips a day that is already stored, or older than the last one", () => {
    expect(planPriceImport(snapshot(10), { products: 10, lastDay: "2026-12-30" })).toBe("skip");
    expect(planPriceImport(snapshot(10), { products: 10, lastDay: "2026-12-31" })).toBe("skip");
  });
  it("refuses a suspiciously small file", () => {
    expect(() => planPriceImport(snapshot(8), { products: 10, lastDay: null })).toThrow("prices 8 of 10 products; refusing");
  });
  it("refuses to run before the catalogue, which the size check needs", () => {
    expect(() => planPriceImport(snapshot(8), { products: 0, lastDay: null })).toThrow("import the Product Catalogue first");
  });
});

describe("priceImportSql", () => {
  it("writes every price once and records the day last", () => {
    const sql = priceImportSql(snapshot(250));
    expect(sql.match(/INSERT OR IGNORE INTO prices/g)).toHaveLength(3);
    expect(sql).toContain("(1,'2026-12-30',129,NULL,115)");
    expect(sql).toContain("(250,'2026-12-30',129,NULL,115)");
    expect(sql.trimEnd().split("\n").at(-1)).toMatch(/^INSERT INTO meta .*'prices_last_day', '2026-12-30'/);
  });
});

describe("parsePriceStore", () => {
  it("reads wrangler's answer", () => {
    const answer = (lastDay: string | null) => JSON.stringify([{ success: true, results: [{ products: 5, lastDay }] }]);
    expect(parsePriceStore(answer(null))).toEqual({ products: 5, lastDay: null });
    expect(parsePriceStore(answer("2026-12-30"))).toEqual({ products: 5, lastDay: "2026-12-30" });
    expect(() => parsePriceStore(answer("yesterday"))).toThrow("invalid stored prices at 0.results.0.lastDay");
  });
  it("never mistakes an unexpected answer for an empty database", () => {
    for (const answer of ["[]", '[{"success":true,"results":[]}]', '[{"success":false,"results":[{"products":0,"lastDay":null}]}]']) {
      expect(() => parsePriceStore(answer)).toThrow("invalid stored prices");
    }
  });
});
