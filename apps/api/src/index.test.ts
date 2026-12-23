import { describe, expect, it } from "vitest";
import worker, { type Env } from "./index";

function fakeDb(first: () => Promise<unknown>): Env {
  return { DB: { prepare: () => ({ first }) } as unknown as D1Database };
}
const TOKEN = "owner-token";
const get = (path: string, env: Env, token?: string) =>
  worker.fetch(
    new Request(`https://api.test${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : {}),
    { ...env, API_TOKEN: TOKEN },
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
