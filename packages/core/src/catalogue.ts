/**
 * Cardmarket's One Piece Product Catalogue (singles only).
 * Source: https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json
 * One Piece is Cardmarket game id 18 (checked by the owner on 2026-12-27). The file has no set name or rarity.
 */
export const CATALOGUE_URL = "https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json";
/** Value of the `game` column for One Piece rows. */
export const GAME = "onepiece";

export interface Product {
  idProduct: number;
  name: string;
  idCategory: number;
  categoryName: string;
  idExpansion: number;
  idMetacard: number;
  dateAdded: string;
}

const NUMBERS = ["idProduct", "idCategory", "idExpansion", "idMetacard"] as const;
const STRINGS = ["name", "categoryName", "dateAdded"] as const;

/** Parses and validates the whole file; throws on anything unexpected so a bad download never reaches the database. */
export function parseCatalogue(text: string): { createdAt: string; products: Product[] } {
  const data: unknown = JSON.parse(text);
  const file = data as { createdAt?: unknown; products?: unknown } | null;
  if (typeof file?.createdAt !== "string" || !Array.isArray(file.products)) {
    throw new Error("not a catalogue: expected createdAt and products");
  }
  const seen = new Set<number>();
  const products = file.products.map((raw: Record<string, unknown>, i): Product => {
    for (const k of NUMBERS) if (typeof raw?.[k] !== "number") throw new Error(`product ${i}: bad ${k}`);
    for (const k of STRINGS) if (typeof raw[k] !== "string") throw new Error(`product ${i}: bad ${k}`);
    const p = raw as unknown as Product;
    if (seen.has(p.idProduct)) throw new Error(`duplicate idProduct ${p.idProduct}`);
    seen.add(p.idProduct);
    return {
      idProduct: p.idProduct,
      name: p.name,
      idCategory: p.idCategory,
      categoryName: p.categoryName,
      idExpansion: p.idExpansion,
      idMetacard: p.idMetacard,
      dateAdded: p.dateAdded,
    };
  });
  return { createdAt: file.createdAt, products };
}
