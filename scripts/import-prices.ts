import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PRICE_GUIDE_URL, PRICE_STORE_QUERY, parsePriceGuide, parsePriceStore, planPriceImport, priceImportSql } from "@cardstats/core";
import { remoteD1 } from "./remote-d1";

const d1 = remoteD1("import-prices.ts");

const res = await fetch(PRICE_GUIDE_URL);
if (!res.ok) throw new Error(`price guide download failed: HTTP ${res.status}`);
const snapshot = parsePriceGuide(await res.text());

if (planPriceImport(snapshot, parsePriceStore(d1("--json", "--command", PRICE_STORE_QUERY))) === "skip") {
  console.log(`prices: ${snapshot.day} is not newer than the last stored day, nothing written`);
} else {
  const file = join(mkdtempSync(join(tmpdir(), "prices-")), "import.sql");
  writeFileSync(file, priceImportSql(snapshot));
  d1("--file", file);
  console.log(`prices: ${snapshot.prices.length} products written for ${snapshot.day}`);
}
