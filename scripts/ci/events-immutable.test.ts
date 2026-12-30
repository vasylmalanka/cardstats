import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { eventsImmutableProblems } from "./events-immutable";

const ROOTS = ["apps", "packages", "scripts", "tests", ".github"];
const SOURCE = /\.(ts|tsx|js|mjs|cjs|sql|sh|yml)$/;
const SKIP = /(^|\/)(node_modules|\.wrangler|dist)(\/|$)|events-immutable(\.test)?\.ts$/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (SKIP.test(path)) return [];
    if (entry.isDirectory()) return sourceFiles(path);
    return SOURCE.test(path) ? [path] : [];
  });
}

describe("events are immutable", () => {
  it.each([
    "UPDATE events SET type = 'x' WHERE id = 1",
    "update events set type = 'x'",
    'UPDATE "events" SET type = 1',
    "UPDATE OR REPLACE events SET type = 1",
    "DELETE FROM events",
    "delete\n  from events where id = 1",
    "DELETE FROM `events`",
    "REPLACE INTO events (id) VALUES (1)",
    "INSERT OR REPLACE INTO events (id) VALUES (1)",
  ])("rejects %s, telling to append a Compensating Event", (sql) => {
    expect(eventsImmutableProblems("a.ts", sql)).toEqual([expect.stringMatching(/^a\.ts: .*Compensating Event/)]);
  });

  it.each([
    "INSERT INTO events (type) VALUES ('x')",
    "SELECT * FROM events",
    "UPDATE stock_articles SET quantity = 1",
    "DELETE FROM stock_articles",
    "UPDATE events_archive SET a = 1",
    "DELETE FROM my_events",
  ])("allows %s", (sql) => {
    expect(eventsImmutableProblems("a.ts", sql)).toEqual([]);
  });

  it("finds none in the repo", () => {
    const files = ROOTS.flatMap(sourceFiles);
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap((file) => eventsImmutableProblems(file, readFileSync(file, "utf8")))).toEqual([]);
  });
});
