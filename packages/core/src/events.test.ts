import { describe, expect, it } from "vitest";
import { applyEvent, parseEvent, projectStock, type Article, type StockEvent } from "./events";

const at = "2026-12-30T10:00:00Z";
const listed: StockEvent = {
  type: "CardListed",
  occurredAt: at,
  articleId: 7,
  idProduct: 100,
  condition: "NM",
  language: "English",
  finish: "normal",
  quantity: 3,
  priceCents: 250,
};
const article: Article = {
  articleId: 7,
  idProduct: 100,
  condition: "NM",
  language: "English",
  finish: "normal",
  quantity: 3,
  priceCents: 250,
};

describe("parseEvent", () => {
  it.each([
    listed,
    { ...listed, type: "ListingImported" },
    { type: "PriceChanged", occurredAt: at, articleId: 7, priceCents: 300 },
    { type: "ListingRemoved", occurredAt: at, articleId: 7 },
    { type: "CardSold", occurredAt: at, articleId: 7, quantity: 1, priceCents: 250 },
  ])("accepts $type", (event) => {
    expect(parseEvent(JSON.stringify(event))).toEqual(event);
  });

  it.each([
    ["not JSON", "{", "not JSON"],
    ["an unknown type", JSON.stringify({ ...listed, type: "CardBurnt" }), "type"],
    ["a missing field", JSON.stringify({ ...listed, priceCents: undefined }), "priceCents"],
    ["a price in euros with decimals", JSON.stringify({ ...listed, priceCents: 2.5 }), "priceCents"],
    ["a zero quantity", JSON.stringify({ ...listed, quantity: 0 }), "quantity"],
    ["a wrong-type article id", JSON.stringify({ ...listed, articleId: "7" }), "articleId"],
    ["an unknown condition", JSON.stringify({ ...listed, condition: "Mint" }), "condition"],
    ["an empty language", JSON.stringify({ ...listed, language: "" }), "language"],
    ["a time that isn't a time", JSON.stringify({ ...listed, occurredAt: "yesterday" }), "occurredAt"],
  ])("rejects %s, saying what is wrong", (_, text, reason) => {
    expect(() => parseEvent(text)).toThrow(reason);
  });
});

describe("applyEvent", () => {
  it("lists an article, and refuses to list it twice", () => {
    expect(applyEvent(undefined, listed)).toEqual({ status: "applied", article });
    expect(applyEvent(article, listed)).toEqual({ status: "rejected", reason: "article 7 is already listed" });
  });
  it("lets an import set the article whether or not it is known", () => {
    const imported: StockEvent = { ...listed, type: "ListingImported", quantity: 1 };
    expect(applyEvent(undefined, imported)).toEqual({ status: "applied", article: { ...article, quantity: 1 } });
    expect(applyEvent(article, imported)).toEqual({ status: "applied", article: { ...article, quantity: 1 } });
  });
  it("changes the price", () => {
    expect(applyEvent(article, { type: "PriceChanged", occurredAt: at, articleId: 7, priceCents: 300 })).toEqual({
      status: "applied",
      article: { ...article, priceCents: 300 },
    });
  });
  it("removes the listing", () => {
    expect(applyEvent(article, { type: "ListingRemoved", occurredAt: at, articleId: 7 })).toEqual({
      status: "applied",
      article: null,
    });
  });
  it("sells part of the quantity, then the rest", () => {
    const sold = (quantity: number): StockEvent => ({
      type: "CardSold",
      occurredAt: at,
      articleId: 7,
      quantity,
      priceCents: 250,
    });
    expect(applyEvent(article, sold(1))).toEqual({ status: "applied", article: { ...article, quantity: 2 } });
    expect(applyEvent(article, sold(3))).toEqual({ status: "applied", article: null });
    expect(applyEvent(article, sold(4))).toEqual({
      status: "rejected",
      reason: "article 7 has 3 in stock, cannot sell 4",
    });
  });
  it.each([
    { type: "PriceChanged", occurredAt: at, articleId: 7, priceCents: 300 },
    { type: "ListingRemoved", occurredAt: at, articleId: 7 },
    { type: "CardSold", occurredAt: at, articleId: 7, quantity: 1, priceCents: 250 },
  ] satisfies StockEvent[])("rejects $type for an article that isn't in stock", (event) => {
    expect(applyEvent(undefined, event)).toEqual({ status: "rejected", reason: "article 7 is not in stock" });
  });
});

describe("projectStock", () => {
  it("replays events into the current articles", () => {
    const other: StockEvent = { ...listed, articleId: 2, quantity: 1 };
    expect(
      projectStock([
        listed,
        other,
        { type: "PriceChanged", occurredAt: at, articleId: 7, priceCents: 300 },
        { type: "CardSold", occurredAt: at, articleId: 2, quantity: 1, priceCents: 250 },
      ]),
    ).toEqual([{ ...article, priceCents: 300 }]);
  });
  it("is empty without events", () => {
    expect(projectStock([])).toEqual([]);
  });
  it("fails loudly on a history that cannot happen", () => {
    expect(() => projectStock([{ type: "ListingRemoved", occurredAt: at, articleId: 7 }])).toThrow(
      "cannot replay ListingRemoved",
    );
  });
});
