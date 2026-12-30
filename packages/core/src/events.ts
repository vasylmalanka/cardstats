import { z } from "zod";
import { parseJson } from "./parse";

const Id = z.int().positive();

export const CONDITIONS = ["MT", "NM", "EX", "GD", "LP", "PL", "PO"] as const;
export const FINISHES = ["normal", "foil"] as const;

const ArticleOfferSchema = z.object({
  articleId: Id,
  idProduct: Id,
  condition: z.enum(CONDITIONS),
  language: z.string().min(1),
  finish: z.enum(FINISHES),
  quantity: Id,
  priceCents: Id,
});

const When = { occurredAt: z.iso.datetime() };

export const EventSchema = z.discriminatedUnion("type", [
  ArticleOfferSchema.extend({ type: z.literal("CardListed"), ...When }),
  ArticleOfferSchema.extend({ type: z.literal("ListingImported"), ...When }),
  z.object({ type: z.literal("PriceChanged"), ...When, articleId: Id, priceCents: Id }),
  z.object({ type: z.literal("ListingRemoved"), ...When, articleId: Id }),
  z.object({ type: z.literal("CardSold"), ...When, articleId: Id, quantity: Id, priceCents: Id }),
]);
export type StockEvent = z.infer<typeof EventSchema>;

export const ArticleSchema = ArticleOfferSchema;
export type Article = z.infer<typeof ArticleSchema>;

export function parseEvent(text: string): StockEvent {
  return parseJson(EventSchema, text, "event");
}

export type Applied = { status: "applied"; article: Article | null } | { status: "rejected"; reason: string };

const rejected = (reason: string): Applied => ({ status: "rejected", reason });
const applied = (article: Article | null): Applied => ({ status: "applied", article });

export function applyEvent(current: Article | undefined, event: StockEvent): Applied {
  switch (event.type) {
    case "CardListed":
      if (current) return rejected(`article ${event.articleId} is already listed`);
      return applied(offerOf(event));
    case "ListingImported":
      return applied(offerOf(event));
    case "PriceChanged":
      if (!current) return rejected(`article ${event.articleId} is not in stock`);
      return applied({ ...current, priceCents: event.priceCents });
    case "ListingRemoved":
      if (!current) return rejected(`article ${event.articleId} is not in stock`);
      return applied(null);
    case "CardSold": {
      if (!current) return rejected(`article ${event.articleId} is not in stock`);
      if (event.quantity > current.quantity) {
        return rejected(`article ${event.articleId} has ${current.quantity} in stock, cannot sell ${event.quantity}`);
      }
      const left = current.quantity - event.quantity;
      return applied(left === 0 ? null : { ...current, quantity: left });
    }
  }
}

function offerOf(event: Extract<StockEvent, { type: "CardListed" | "ListingImported" }>): Article {
  return ArticleSchema.parse(event);
}

export function projectStock(events: readonly StockEvent[]): Article[] {
  const stock = new Map<number, Article>();
  for (const event of events) {
    const result = applyEvent(stock.get(event.articleId), event);
    if (result.status === "rejected") throw new Error(`cannot replay ${event.type} at ${event.occurredAt}: ${result.reason}`);
    if (result.article) stock.set(event.articleId, result.article);
    else stock.delete(event.articleId);
  }
  return [...stock.values()].sort((a, b) => a.articleId - b.articleId);
}
