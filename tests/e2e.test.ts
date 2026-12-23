import { describe, expect, it } from "vitest";
import { isHealthy } from "@cardstats/core";
import { eventually } from "./eventually";

// Runs against the PR's preview deploy (E2E_API_URL, E2E_DASHBOARD_URL).
const api = process.env.E2E_API_URL;
const dashboard = process.env.E2E_DASHBOARD_URL;

describe("preview e2e", () => {
  it("has target URLs", () => {
    expect(api, "E2E_API_URL").toBeTruthy();
    expect(dashboard, "E2E_DASHBOARD_URL").toBeTruthy();
  });
  it("preview API /health is ok", () =>
    eventually(async () => {
      const res = await fetch(`${api}/health`);
      expect(res.status).toBe(200);
      expect(isHealthy(await res.json())).toBe(true);
    }));
  it("preview dashboard shows health", () =>
    eventually(async () => {
      expect(await (await fetch(`${dashboard}/`)).text()).toContain("API health");
      expect(isHealthy(await (await fetch(`${dashboard}/api/health`)).json())).toBe(true);
    }));
});
