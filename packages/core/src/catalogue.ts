import { z } from "zod";
import { parseJson } from "./parse";

/**
 * Cardmarket's One Piece Product Catalogue (singles only).
 * Source: https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json
 * One Piece is Cardmarket game id 18 (checked by the owner on 2026-12-27). The file has no set name or rarity.
 */
export const CATALOGUE_URL = "https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json";
/** Value of the `game` column for One Piece rows. */
export const GAME = "onepiece";

const Id = z.int().positive();

export const ProductSchema = z.object({
  idProduct: Id,
  name: z.string().min(1),
  idCategory: Id,
  categoryName: z.string().min(1),
  idExpansion: Id,
  idMetacard: z.int().nonnegative(),
  /** Cardmarket's own format, without a time zone. */
  dateAdded: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/, "expected YYYY-MM-DD HH:MM:SS"),
});
export type Product = z.infer<typeof ProductSchema>;

const CatalogueFileSchema = z.object({
  version: z.literal(1),
  createdAt: z.string().min(1),
  products: z.array(ProductSchema).min(1),
});
export type CatalogueFile = z.infer<typeof CatalogueFileSchema>;

/** Checks the whole file; throws on anything unexpected, so a bad download never reaches the database. */
export function parseCatalogue(text: string): CatalogueFile {
  const file = parseJson(CatalogueFileSchema, text, "catalogue");
  const seen = new Set<number>();
  for (const { idProduct } of file.products) {
    if (seen.has(idProduct)) throw new Error(`invalid catalogue: duplicate idProduct ${idProduct}`);
    seen.add(idProduct);
  }
  return file;
}

// `wrangler d1 execute --json` prints one entry per statement. Exactly one successful entry is expected:
// reading anything else as "nothing stored" would switch off the shrink check.
const StoredProductsSchema = z.tuple([z.object({ success: z.literal(true), results: z.array(ProductSchema) })]);

/** Checks wrangler's answer to the query for stored products. */
export function parseStoredProducts(text: string): Product[] {
  const [{ results }] = parseJson(StoredProductsSchema, text, "stored products");
  return results;
}
