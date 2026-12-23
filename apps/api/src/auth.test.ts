import { describe, expect, it } from "vitest";
import { isAuthorized } from "./auth";

const req = (authorization?: string) =>
  new Request("https://api.test/x", authorization ? { headers: { authorization } } : {});

describe("isAuthorized", () => {
  it("accepts the right bearer token", async () => {
    expect(await isAuthorized(req("Bearer s3cret"), "s3cret")).toBe(true);
  });
  it("rejects a missing header, wrong token, wrong scheme", async () => {
    expect(await isAuthorized(req(), "s3cret")).toBe(false);
    expect(await isAuthorized(req("Bearer nope"), "s3cret")).toBe(false);
    expect(await isAuthorized(req("Basic s3cret"), "s3cret")).toBe(false);
  });
  it("fails closed when no token is configured", async () => {
    expect(await isAuthorized(req("Bearer "), undefined)).toBe(false);
    expect(await isAuthorized(req("Bearer x"), "")).toBe(false);
  });
});
