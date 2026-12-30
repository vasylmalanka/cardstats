import { z } from "zod";
import { parseJson } from "./parse";

export const CATALOGUE_URL = "https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json";
export const GAME = "onepiece";

const Id = z.int().positive();

export const ProductSchema = z.object({
  idProduct: Id,
  name: z.string().min(1),
  idCategory: Id,
  categoryName: z.string().min(1),
  idExpansion: Id,
  idMetacard: z.int().nonnegative(),
  dateAdded: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/, "expected YYYY-MM-DD HH:MM:SS"),
});
export type Product = z.infer<typeof ProductSchema>;

const CatalogueFileSchema = z.object({
  version: z.literal(1),
  createdAt: z.string().min(1),
  products: z.array(ProductSchema).min(1),
});
export type CatalogueFile = z.infer<typeof CatalogueFileSchema>;

export function parseCatalogue(text: string): CatalogueFile {
  const file = parseJson(CatalogueFileSchema, text, "catalogue");
  const seen = new Set<number>();
  for (const { idProduct } of file.products) {
    if (seen.has(idProduct)) throw new Error(`invalid catalogue: duplicate idProduct ${idProduct}`);
    seen.add(idProduct);
  }
  return file;
}

const StoredProductsSchema = z.tuple([z.object({ success: z.literal(true), results: z.array(ProductSchema) })]);

export function parseStoredProducts(text: string): Product[] {
  const [{ results }] = parseJson(StoredProductsSchema, text, "stored products");
  return results;
}
