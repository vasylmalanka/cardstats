import type { PrivateApi } from "@cardstats/core";
import { describe, expect, it } from "vitest";
import { onRequestGet } from "./catalogue";

const summaryWhen = (catalogueSummary: PrivateApi["catalogueSummary"]) =>
  onRequestGet({ env: { API: { catalogueSummary, stock: () => Promise.resolve([]), rebuildStock: () => Promise.resolve() } } });

describe("dashboard /api/catalogue", () => {
  it("reads the summary over the service binding, sending no token", async () => {
    const res = await summaryWhen(async () => ({ count: 5, refreshedAt: "2026-12-28T04:00:00Z" }));
    expect(await res.json()).toEqual({ count: 5, refreshedAt: "2026-12-28T04:00:00Z" });
  });
  it("502s when the API is unreachable or sends an impossible summary", async () => {
    expect((await summaryWhen(() => Promise.reject(new Error("down")))).status).toBe(502);
    expect((await summaryWhen(async () => ({ count: -1, refreshedAt: null }))).status).toBe(502);
  });
});
