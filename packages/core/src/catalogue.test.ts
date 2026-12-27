import { describe, expect, it } from "vitest";
import fixture from "./fixtures/products_singles_18.trimmed.json";
import { parseCatalogue } from "./catalogue";

describe("parseCatalogue", () => {
  it("parses a trimmed real Cardmarket file", () => {
    const { createdAt, products } = parseCatalogue(JSON.stringify(fixture));
    expect(createdAt).toBe("2026-12-27T09:40:56+0100");
    expect(products).toHaveLength(7);
    expect(products[0]).toEqual({
      idProduct: 690368,
      name: "Roronoa Zoro (OP01-001)",
      idCategory: 1621,
      categoryName: "One Piece Single",
      idExpansion: 5229,
      idMetacard: 415369,
      dateAdded: "2022-12-28 22:11:43",
    });
  });
  it("rejects anything that is not a catalogue", () => {
    expect(() => parseCatalogue("<html>blocked</html>")).toThrow();
    expect(() => parseCatalogue("{}")).toThrow(/products/);
    expect(() => parseCatalogue(JSON.stringify({ createdAt: "x", products: [{ idProduct: "1" }] }))).toThrow(/product 0/);
  });
  it("rejects duplicate product ids", () => {
    const p = fixture.products[0];
    expect(() => parseCatalogue(JSON.stringify({ createdAt: "x", products: [p, p] }))).toThrow(/duplicate/);
  });
});
