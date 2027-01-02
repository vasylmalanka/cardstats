import { z } from "zod";
import { GAME } from "./catalogue";
import { parseJson } from "./parse";
import type { PriceSnapshot } from "./price-guide";

const LAST_DAY_KEY = "prices_last_day";
const SMALLEST_PLAUSIBLE_SHARE_OF_PRODUCTS = 0.9;
const CHUNK = 100;

const PriceStoreSchema = z.object({ products: z.int().nonnegative(), lastDay: z.iso.date().nullable() });
export type PriceStore = z.infer<typeof PriceStoreSchema>;

export const PRICE_STORE_QUERY = `SELECT (SELECT COUNT(*) FROM products WHERE game = '${GAME}') AS products, (SELECT value FROM meta WHERE key = '${LAST_DAY_KEY}') AS lastDay`;

const StoredSchema = z.tuple([z.object({ success: z.literal(true), results: z.tuple([PriceStoreSchema]) })]);

export function parsePriceStore(text: string): PriceStore {
  const [{ results }] = parseJson(StoredSchema, text, "stored prices");
  return results[0];
}

export function planPriceImport({ day, prices }: PriceSnapshot, { products, lastDay }: PriceStore): "import" | "skip" {
  if (products === 0) throw new Error("no products stored; import the Product Catalogue first");
  if (prices.length < products * SMALLEST_PLAUSIBLE_SHARE_OF_PRODUCTS) {
    throw new Error(`price guide prices ${prices.length} of ${products} products; refusing to import`);
  }
  return lastDay !== null && day <= lastDay ? "skip" : "import";
}

const orNull = (cents: number | null) => (cents === null ? "NULL" : String(cents));

export function priceImportSql({ day, prices }: PriceSnapshot): string {
  const out: string[] = [];
  for (let i = 0; i < prices.length; i += CHUNK) {
    const values = prices
      .slice(i, i + CHUNK)
      .map((p) => `(${p.idProduct},'${day}',${orNull(p.avgCents)},${orNull(p.lowCents)},${orNull(p.avg7Cents)})`);
    out.push(`INSERT OR IGNORE INTO prices (id_product, day, avg_cents, low_cents, avg7_cents) VALUES ${values.join(",")};`);
  }
  out.push(
    `INSERT INTO meta (key, value) VALUES ('${LAST_DAY_KEY}', '${day}') ON CONFLICT (key) DO UPDATE SET value = excluded.value;`,
  );
  return out.join("\n") + "\n";
}
