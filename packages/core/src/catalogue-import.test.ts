import { describe, expect, it } from "vitest";
import fixture from "./fixtures/products_singles_18.trimmed.json";
import { parseCatalogue } from "./catalogue";
import { changedProducts, importSql } from "./catalogue-import";

const { products } = parseCatalogue(JSON.stringify(fixture));

describe("changedProducts", () => {
  it("returns everything when the database is empty", () => {
    expect(changedProducts([], products)).toEqual(products);
  });
  it("returns nothing when the same file is imported again", () => {
    expect(changedProducts(products, products)).toEqual([]);
  });
  it("returns only new and changed products", () => {
    const stored = products.slice(1).map((p, i) => (i === 0 ? { ...p, name: "Old name" } : p));
    expect(changedProducts(stored, products).map((p) => p.idProduct)).toEqual([
      products[0]?.idProduct,
      products[1]?.idProduct,
    ]);
  });
});

describe("importSql", () => {
  it("upserts changed rows and stamps the refresh time", () => {
    const sql = importSql(products.slice(0, 1).map((p) => ({ ...p, name: "It's" })), "2026-12-28T04:00:00Z");
    expect(sql).toContain("INSERT INTO products");
    expect(sql).toContain("ON CONFLICT (game, id_product) DO UPDATE");
    expect(sql).toContain("'It''s'");
    expect(sql).toContain("catalogue_refreshed_at");
    expect(sql).toContain("2026-12-28T04:00:00Z");
  });
  it("writes only the refresh time when nothing changed", () => {
    const sql = importSql([], "2026-12-28T04:00:00Z");
    expect(sql).not.toContain("INSERT INTO products");
    expect(sql).toContain("catalogue_refreshed_at");
  });
});
