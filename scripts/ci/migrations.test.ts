import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { migrationProblems } from "./migrations";

const DIR = "apps/api/migrations";

describe("migrations survive a rollback", () => {
  it.each([
    ["0009_prices.sql", "DROP TABLE prices;", "_contract_"],
    ["0009_prices.sql", "alter table prices\n  drop column trend;", "_contract_"],
    ["0009_prices_contract.sql", "DROP TABLE prices;", "_contract_"],
    ["0009_prices.sql", "ALTER TABLE prices RENAME TO price_snapshots;", "add the new name"],
    ["0009_contract_prices.sql", "ALTER TABLE prices RENAME COLUMN a TO b;", "add the new name"],
    ["0009_prices.sql", "ALTER TABLE prices ADD COLUMN low REAL NOT NULL;", "default"],
    ["0009_prices.sql", "ALTER TABLE prices ADD low REAL NOT NULL;", "default"],
    ["0009_contract_prices.sql", "ALTER TABLE prices ADD COLUMN low REAL NOT NULL;", "default"],
    ["0009_prices.sql", "ALTER TABLE prices ADD COLUMN note TEXT NOT NULL CHECK (note <> 'default');", "default"],
  ])("rejects %s: %s", (file, sql, fix) => {
    expect(migrationProblems(file, sql)).toEqual([expect.stringMatching(new RegExp(`^${file}: .*${fix}`))]);
  });

  it.each([
    ["0009_prices.sql", "CREATE TABLE prices (id INTEGER NOT NULL, low REAL NOT NULL);"],
    ["0009_prices.sql", "ALTER TABLE prices ADD COLUMN low REAL;"],
    ["0009_prices.sql", "ALTER TABLE prices ADD COLUMN low REAL NOT NULL DEFAULT 0;"],
    ["0009_prices.sql", "ALTER TABLE prices ADD COLUMN low REAL; CREATE TABLE b (id INTEGER NOT NULL);"],
    ["0009_prices.sql", "INSERT INTO meta (key, value) VALUES ('it''s a drop', 'rename');"],
    ["0009_contract_old_prices.sql", "DROP TABLE prices;"],
  ])("allows %s: %s", (file, sql) => {
    expect(migrationProblems(file, sql)).toEqual([]);
  });

  it("reports every problem in a file", () => {
    expect(migrationProblems("0009_prices.sql", "DROP TABLE a; ALTER TABLE b RENAME TO c;")).toHaveLength(2);
  });

  it("finds none in the repo", () => {
    const files = readdirSync(DIR);
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap((file) => migrationProblems(file, readFileSync(`${DIR}/${file}`, "utf8")))).toEqual([]);
  });
});
