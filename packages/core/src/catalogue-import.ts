import { GAME, type Product } from "./catalogue";

/** Meta key holding the time of the last successful catalogue import. */
export const REFRESHED_KEY = "catalogue_refreshed_at";

const same = (a: Product, b: Product) =>
  a.name === b.name &&
  a.idCategory === b.idCategory &&
  a.categoryName === b.categoryName &&
  a.idExpansion === b.idExpansion &&
  a.idMetacard === b.idMetacard &&
  a.dateAdded === b.dateAdded;

/** Products that are new or differ from what's stored, so a daily run writes far fewer rows than D1's daily limit. */
export function changedProducts(stored: Product[], incoming: Product[]): Product[] {
  const byId = new Map(stored.map((p) => [p.idProduct, p]));
  return incoming.filter((p) => {
    const old = byId.get(p.idProduct);
    return !old || !same(old, p);
  });
}

const str = (s: string) => `'${s.replaceAll("'", "''")}'`;
const CHUNK = 100;

/** SQL that upserts the given products, then records the refresh time. Idempotent. */
export function importSql(changed: Product[], refreshedAt: string): string {
  const out: string[] = [];
  for (let i = 0; i < changed.length; i += CHUNK) {
    const values = changed
      .slice(i, i + CHUNK)
      .map(
        (p) =>
          `(${str(GAME)},${p.idProduct},${str(p.name)},${p.idCategory},${str(p.categoryName)},${p.idExpansion},${p.idMetacard},${str(p.dateAdded)})`,
      );
    out.push(
      `INSERT INTO products (game, id_product, name, id_category, category_name, id_expansion, id_metacard, date_added) VALUES ${values.join(",")} ` +
        `ON CONFLICT (game, id_product) DO UPDATE SET name = excluded.name, id_category = excluded.id_category, category_name = excluded.category_name, id_expansion = excluded.id_expansion, id_metacard = excluded.id_metacard, date_added = excluded.date_added;`,
    );
  }
  out.push(
    `INSERT INTO meta (key, value) VALUES (${str(REFRESHED_KEY)}, ${str(refreshedAt)}) ON CONFLICT (key) DO UPDATE SET value = excluded.value;`,
  );
  return out.join("\n") + "\n";
}
