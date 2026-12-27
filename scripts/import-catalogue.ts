// Daily Product Catalogue import (runs in GitHub Actions via scripts/ci/import-catalogue.sh).
// Downloads the file once, validates all of it, and only then writes the new and changed products to D1.
// Any failure exits non-zero before or during the write; nothing is ever deleted, so old data survives
// and re-running is safe (the refresh time is the last statement, so a half-finished run keeps the old one).
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CATALOGUE_URL, GAME, changedProducts, importSql, parseCatalogue, type Product } from "@cardstats/core";

const [dbName, config] = process.argv.slice(2);
if (!dbName || !config) throw new Error("usage: import-catalogue.ts <database-name> <wrangler-config>");

const d1 = (...args: string[]) =>
  execFileSync("pnpm", ["exec", "wrangler", "d1", "execute", dbName, "--remote", "--config", config, ...args], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });

const res = await fetch(CATALOGUE_URL, { headers: { "user-agent": "cardstats-import" } });
if (!res.ok) throw new Error(`catalogue download failed: HTTP ${res.status}`);
const { products } = parseCatalogue(await res.text());

const rows = JSON.parse(
  d1(
    "--json",
    "--command",
    `SELECT id_product AS idProduct, name, id_category AS idCategory, category_name AS categoryName, id_expansion AS idExpansion, id_metacard AS idMetacard, date_added AS dateAdded FROM products WHERE game = '${GAME}'`,
  ),
) as { results: Product[] }[];
const stored = rows[0]?.results ?? [];

// A truncated or emptied file would parse fine; refuse it rather than trust it.
if (products.length < stored.length * 0.9) {
  throw new Error(`catalogue shrank from ${stored.length} to ${products.length} products; refusing to import`);
}

const changed = changedProducts(stored, products);
const dir = mkdtempSync(join(tmpdir(), "catalogue-"));
const file = join(dir, "import.sql");
writeFileSync(file, importSql(changed, new Date().toISOString()));
d1("--file", file);
console.log(`catalogue: ${products.length} products, ${changed.length} new or changed written`);
