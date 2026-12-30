import { describe, expect, it } from "vitest";
import { healthError, healthOk, parseHealth } from "./health";

describe("health", () => {
  it("reads back what the API sends", () => {
    expect(parseHealth(JSON.stringify(healthOk("v1")))).toEqual({ status: "ok", db: "v1" });
    expect(parseHealth(JSON.stringify(healthError()))).toEqual({ status: "error" });
  });
  it("rejects anything else", () => {
    expect(() => parseHealth("null")).toThrow("invalid health response");
    expect(() => parseHealth('{"status":"fine"}')).toThrow("invalid health response at status");
    expect(() => parseHealth('{"status":"ok"}')).toThrow("invalid health response at db");
  });
});
