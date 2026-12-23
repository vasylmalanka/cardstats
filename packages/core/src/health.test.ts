import { describe, expect, it } from "vitest";
import { healthError, healthOk, isHealthy } from "./health";

describe("health", () => {
  it("reports ok with the database value", () => {
    expect(healthOk("v1")).toEqual({ status: "ok", db: "v1" });
  });
  it("is healthy only when status is ok", () => {
    expect(isHealthy(healthOk("v1"))).toBe(true);
    expect(isHealthy(healthError())).toBe(false);
    expect(isHealthy(null)).toBe(false);
    expect(isHealthy("ok")).toBe(false);
  });
});
