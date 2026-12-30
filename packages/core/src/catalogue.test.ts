import { describe, expect, it } from "vitest";
import fixture from "./fixtures/products_singles_18.trimmed.json";
import { parseCatalogue, parseStoredProducts, type Product } from "./catalogue";

const zoro: Product = {
  idProduct: 690368,
  name: "Roronoa Zoro (OP01-001)",
  idCategory: 1621,
  categoryName: "One Piece Single",
  idExpansion: 5229,
  idMetacard: 415369,
  dateAdded: "2022-12-28 22:11:43",
};
const fileWith = (...products: object[]) => JSON.stringify({ version: 1, createdAt: "x", products });

describe("parseCatalogue", () => {
  it("parses a trimmed real Cardmarket file", () => {
    const { createdAt, products } = parseCatalogue(JSON.stringify(fixture));
    expect(createdAt).toBe("2026-12-27T09:40:56+0100");
    expect(products).toHaveLength(7);
    expect(products[0]).toEqual(zoro);
  });
  it("rejects anything that is not a catalogue", () => {
    expect(() => parseCatalogue("<html>blocked</html>")).toThrow("invalid catalogue: not JSON");
    expect(() => parseCatalogue("{}")).toThrow("invalid catalogue at version");
    expect(() => parseCatalogue(fileWith())).toThrow("invalid catalogue at products");
  });
  it("rejects a new file version, since its fields may mean something else", () => {
    expect(() => parseCatalogue(JSON.stringify({ version: 2, createdAt: "x", products: [zoro] }))).toThrow("at version");
  });
  it.each([
    ["idProduct", "690368"],
    ["idProduct", 1.5],
    ["idExpansion", null],
    ["name", ""],
    ["dateAdded", "28/12/2022"],
  ])("names the product and field when %s is %j", (field, bad) => {
    expect(() => parseCatalogue(fileWith(zoro, { ...zoro, idProduct: 2, [field]: bad }))).toThrow(
      `invalid catalogue at products.1.${field}`,
    );
  });
  it("rejects duplicate product ids", () => {
    expect(() => parseCatalogue(fileWith(zoro, zoro))).toThrow("duplicate idProduct 690368");
  });
});

describe("parseStoredProducts", () => {
  it("reads wrangler's answer", () => {
    expect(parseStoredProducts(JSON.stringify([{ success: true, results: [zoro], meta: {} }]))).toEqual([zoro]);
    expect(parseStoredProducts(JSON.stringify([{ success: true, results: [] }]))).toEqual([]);
  });
  it("never mistakes an unexpected answer for an empty database", () => {
    expect(() => parseStoredProducts("[]")).toThrow("invalid stored products");
    expect(() => parseStoredProducts('[{"success":false,"results":[]}]')).toThrow("invalid stored products at 0.success");
    expect(() => parseStoredProducts('{"error":"busy"}')).toThrow("invalid stored products");
  });
});
