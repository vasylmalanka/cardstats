import { z } from "zod";
import { parseJson, rejectDuplicateProducts } from "./parse";

export const PRICE_GUIDE_URL = "https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_18.json";

const SINGLES_CATEGORY = 1621;

const Id = z.int().positive();
const Cents = z.int().nonnegative().nullable();
const Euros = z.number().nonnegative().multipleOf(0.01, "expected whole cents").nullable();

export const ProductPriceSchema = z.object({ idProduct: Id, avgCents: Cents, lowCents: Cents, avg7Cents: Cents });
export type ProductPrice = z.infer<typeof ProductPriceSchema>;
export type PriceSnapshot = { day: string; prices: ProductPrice[] };

const PriceGuideFileSchema = z.object({
  version: z.literal(1),
  createdAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/, "expected YYYY-MM-DDTHH:MM:SS+HHMM")
    .transform((createdAt) => createdAt.slice(0, 10))
    .pipe(z.iso.date()),
  priceGuides: z.array(z.object({ idProduct: Id, idCategory: Id, avg: Euros, low: Euros, avg7: Euros })).min(1),
});

const toCents = (euros: number | null) => (euros === null ? null : Math.round(euros * 100));

export function parsePriceGuide(text: string): PriceSnapshot {
  const { createdAt, priceGuides } = parseJson(PriceGuideFileSchema, text, "price guide");
  rejectDuplicateProducts(priceGuides, "price guide");
  const singles = priceGuides.filter(({ idCategory }) => idCategory === SINGLES_CATEGORY);
  if (singles.length === 0) throw new Error("invalid price guide: no singles");
  return {
    day: createdAt,
    prices: singles.map(({ idProduct, avg, low, avg7 }) => ({
      idProduct,
      avgCents: toCents(avg),
      lowCents: toCents(low),
      avg7Cents: toCents(avg7),
    })),
  };
}
