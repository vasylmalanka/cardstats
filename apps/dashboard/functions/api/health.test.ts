import { describe, expect, it } from "vitest";
import { onRequestGet } from "./health";

describe("dashboard /api/health", () => {
  it("proxies the API health response", async () => {
    const API = { fetch: async () => Response.json({ status: "ok", db: "1" }) } as unknown as Fetcher;
    const res = await onRequestGet({ env: { API } });
    expect(await res.json()).toEqual({ status: "ok", db: "1" });
  });
  it("reports an error when the API is unreachable", async () => {
    const API = { fetch: async () => Promise.reject(new Error("down")) } as unknown as Fetcher;
    const res = await onRequestGet({ env: { API } });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ status: "error" });
  });
});
