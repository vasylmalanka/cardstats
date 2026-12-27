import { describe, expect, it } from "vitest";
import { onRequestGet } from "./catalogue";

describe("dashboard /api/catalogue", () => {
  it("reads the summary over the service binding, sending no token", async () => {
    const API = { catalogueSummary: async () => ({ count: 5, refreshedAt: "2026-12-28T04:00:00Z" }) };
    const res = await onRequestGet({ env: { API } as never });
    expect(await res.json()).toEqual({ count: 5, refreshedAt: "2026-12-28T04:00:00Z" });
  });
  it("502s when the API is unreachable", async () => {
    const API = { catalogueSummary: async () => Promise.reject(new Error("down")) };
    expect((await onRequestGet({ env: { API } as never })).status).toBe(502);
  });
});
