import type { PrivateApi } from "@cardstats/core";
import { describe, expect, it } from "vitest";
import { onRequestGet } from "./products";

const zoro = { idProduct: 1, name: "Roronoa Zoro (OP01-001)" };
const search = (query: string, searchProducts: PrivateApi["searchProducts"] = async () => [zoro]) =>
  onRequestGet({ env: { API: { searchProducts } }, request: new Request(`https://dashboard.test/api/products${query}`) });

describe("dashboard /api/products", () => {
  it("passes the trimmed search to the API", async () => {
    const searched: string[] = [];
    const res = await search("?search=%20zoro%20", async (text) => {
      searched.push(text);
      return [zoro];
    });
    expect(await res.json()).toEqual([zoro]);
    expect(searched).toEqual(["zoro"]);
  });
  it.each(["", "?search=", "?search=%20z%20", `?search=${"z".repeat(101)}`])("400s for the search %j", async (query) => {
    expect((await search(query)).status).toBe(400);
  });
  it("502s when the API is unreachable or sends an impossible product", async () => {
    expect((await search("?search=zoro", () => Promise.reject(new Error("down")))).status).toBe(502);
    expect((await search("?search=zoro", async () => [{ ...zoro, name: "" }])).status).toBe(502);
  });
});
