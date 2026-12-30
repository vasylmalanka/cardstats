import { describe, expect, it } from "vitest";
import { onRequestGet } from "./health";

const healthWhen = (fetch: () => Promise<Response>) => onRequestGet({ env: { API: { fetch } } });

describe("dashboard /api/health", () => {
  it("passes on the API's health", async () => {
    const res = await healthWhen(async () => Response.json({ status: "ok", db: "1" }));
    expect(await res.json()).toEqual({ status: "ok", db: "1" });
  });
  it("reports an error when the API is unreachable or answers nonsense", async () => {
    for (const fetch of [() => Promise.reject(new Error("down")), async () => new Response("<html>")]) {
      const res = await healthWhen(fetch);
      expect(res.status).toBe(502);
      expect(await res.json()).toEqual({ status: "error" });
    }
  });
});
