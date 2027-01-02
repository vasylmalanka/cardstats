import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CATALOGUE_URL, GAME, changedProducts, importSql, parseCatalogue, parseStoredProducts } from "@cardstats/core";
import { remoteD1 } from "./remote-d1";

const SMALLEST_PLAUSIBLE_SHARE_OF_STORED = 0.9;

const d1 = remoteD1("import-catalogue.ts");

const res = await fetch(CATALOGUE_URL);
if (!res.ok) throw new Error(`catalogue download failed: HTTP ${res.status}`);
const { products } = parseCatalogue(await res.text());

const stored = parseStoredProducts(
  d1(
    "--json",
    "--command",
    `SELECT id_product AS idProduct, name, id_category AS idCategory, category_name AS categoryName, id_expansion AS idExpansion, id_metacard AS idMetacard, date_added AS dateAdded FROM products WHERE game = '${GAME}'`,
  ),
);

if (products.length < stored.length * SMALLEST_PLAUSIBLE_SHARE_OF_STORED) {
  throw new Error(`catalogue shrank from ${stored.length} to ${products.length} products; refusing to import`);
}

const changed = changedProducts(stored, products);
const dir = mkdtempSync(join(tmpdir(), "catalogue-"));
const file = join(dir, "import.sql");
writeFileSync(file, importSql(changed, new Date().toISOString()));
d1("--file", file);
console.log(`catalogue: ${products.length} products, ${changed.length} new or changed written`);
