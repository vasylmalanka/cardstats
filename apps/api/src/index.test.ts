import { describe, expect, it } from "vitest";
import worker, { type Env } from "./index";

function fakeDb(first: () => Promise<unknown>): Env {
  return { DB: { prepare: () => ({ first }) } as unknown as D1Database };
}
const get = (path: string, env: Env) => worker.fetch(new Request(`https://api.test${path}`), env);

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
    expect((await get("/nope", fakeDb(async () => null))).status).toBe(404);
  });
});
