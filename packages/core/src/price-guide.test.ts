import { describe, expect, it } from "vitest";
import fixture from "./fixtures/price_guide_18.trimmed.json";
import { parsePriceGuide } from "./price-guide";

const zoro = { idProduct: 690368, idCategory: 1621, avg: 1.29, low: 0.02, trend: 1.1, avg1: 1, avg7: 1.15, avg30: 1.2 };
const sealed = { ...zoro, idProduct: 5, idCategory: 1622 };
const guideWith = (...priceGuides: object[]) => JSON.stringify({ version: 1, createdAt: "2026-12-30T02:47:12+0100", priceGuides });

describe("parsePriceGuide", () => {
  it("parses a trimmed real Cardmarket file", () => {
    expect(parsePriceGuide(JSON.stringify(fixture))).toEqual({
      day: "2027-01-02",
      prices: [
        { idProduct: 690368, avgCents: 237, lowCents: 80, avg7Cents: 187 },
        { idProduct: 691065, avgCents: null, lowCents: 199, avg7Cents: 547 },
        { idProduct: 690371, avgCents: 21, lowCents: null, avg7Cents: 21 },
        { idProduct: 696353, avgCents: null, lowCents: null, avg7Cents: null },
      ],
    });
  });
  it("keeps the day and the average, low and 7-day average of singles, as whole cents", () => {
    expect(parsePriceGuide(guideWith(zoro, sealed))).toEqual({
      day: "2026-12-30",
      prices: [{ idProduct: 690368, avgCents: 129, lowCents: 2, avg7Cents: 115 }],
    });
  });
  it("keeps a missing price missing", () => {
    const [price] = parsePriceGuide(guideWith({ ...zoro, avg: null, low: null, avg7: null })).prices;
    expect(price).toEqual({ idProduct: 690368, avgCents: null, lowCents: null, avg7Cents: null });
  });
  it("rejects anything that is not a price guide", () => {
    expect(() => parsePriceGuide("<html>blocked</html>")).toThrow("invalid price guide: not JSON");
    expect(() => parsePriceGuide("{}")).toThrow("invalid price guide at version");
    expect(() => parsePriceGuide(guideWith())).toThrow("invalid price guide at priceGuides");
    expect(() => parsePriceGuide(guideWith(sealed))).toThrow("invalid price guide: no singles");
    expect(() => parsePriceGuide(guideWith(zoro).replace("2026-12-30T", "30/12/2026 "))).toThrow("at createdAt");
    expect(() => parsePriceGuide(guideWith(zoro).replace("2026-12-30T", "2026-13-45T"))).toThrow("at createdAt");
    expect(() => parsePriceGuide(guideWith(zoro).replace('"version":1', '"version":2'))).toThrow("at version");
  });
  it.each([
    ["idProduct", "690368"],
    ["idCategory", null],
    ["avg", "1.29"],
    ["avg", undefined],
    ["low", -1],
    ["avg7", 1.234],
  ])("names the product and field when %s is %j", (field, bad) => {
    expect(() => parsePriceGuide(guideWith(zoro, { ...zoro, idProduct: 2, [field]: bad }))).toThrow(
      `invalid price guide at priceGuides.1.${field}`,
    );
  });
  it("rejects duplicate product ids", () => {
    expect(() => parsePriceGuide(guideWith(zoro, zoro))).toThrow("duplicate idProduct 690368");
  });
});
