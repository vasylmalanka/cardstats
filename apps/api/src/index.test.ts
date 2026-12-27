import { describe, expect, it } from "vitest";
import { Api, type Env } from "./index";

function fakeDb(first: () => Promise<unknown>): Env {
  return { DB: { prepare: () => ({ bind: () => ({ first }), first }) } as unknown as D1Database };
}
const TOKEN = "owner-token";
const get = (path: string, env: Env, token?: string) =>
  new Api({} as ExecutionContext, { ...env, API_TOKEN: TOKEN }).fetch(
    new Request(`https://api.test${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : {}),
  );

describe("GET /health", () => {
  it("returns ok with the row read from D1", async () => {
    const res = await get("/health", fakeDb(async () => ({ value: "1" })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", db: "1" });
  });
  it("returns 503 when the row is missing", async () => {
    const res = await get("/health", fakeDb(async () => null));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: "error" });
  });
  it("returns 503 when D1 throws", async () => {
    const res = await get("/health", fakeDb(async () => Promise.reject(new Error("down"))));
    expect(res.status).toBe(503);
  });
  it("404s on other paths", async () => {
    expect((await get("/nope", fakeDb(async () => null), TOKEN)).status).toBe(404);
  });
});

describe("owner-only access", () => {
  it("401s without the token, even on unknown paths", async () => {
    const res = await get("/nope", fakeDb(async () => null));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe("Bearer");
  });
  it("401s with a wrong token", async () => {
    expect((await get("/nope", fakeDb(async () => null), "wrong")).status).toBe(401);
  });
  it("200s on a protected route with the token", async () => {
    expect((await get("/auth/check", fakeDb(async () => null), TOKEN)).status).toBe(200);
  });
  it("401s on that route without it", async () => {
    expect((await get("/auth/check", fakeDb(async () => null))).status).toBe(401);
  });
  it("keeps /health public", async () => {
    expect((await get("/health", fakeDb(async () => ({ value: "1" })))).status).toBe(200);
  });
});

const catalogueDb = (): Env =>
  fakeDb(async () => ({ n: 13373, refreshed: "2026-12-28T04:00:00Z" }));

describe("catalogue summary", () => {
  it("reaches the dashboard through the RPC method, with no token", async () => {
    const api = new Api({} as ExecutionContext, catalogueDb());
    expect(await api.catalogueSummary()).toEqual({ count: 13373, refreshedAt: "2026-12-28T04:00:00Z" });
  });
  it("reports no refresh yet on an empty database", async () => {
    const api = new Api({} as ExecutionContext, fakeDb(async () => ({ n: 0, refreshed: null })));
    expect(await api.catalogueSummary()).toEqual({ count: 0, refreshedAt: null });
  });
  it("serves the same data over HTTP only with the token", async () => {
    expect((await get("/catalogue", catalogueDb())).status).toBe(401);
    const res = await get("/catalogue", catalogueDb(), TOKEN);
    expect(await res.json()).toEqual({ count: 13373, refreshedAt: "2026-12-28T04:00:00Z" });
  });
});
