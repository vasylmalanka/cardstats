import { describe, expect, it } from "vitest";
import { isHealthy } from "@cardstats/core";
import { fetchDashboard } from "./access";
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
      const page = await fetchDashboard(`${dashboard}/`);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain("API health");
      const res = await fetchDashboard(`${dashboard}/api/health`);
      expect(isHealthy(await res.json())).toBe(true);
    }));
  it("preview dashboard reads the catalogue over the private entrance", () =>
    eventually(async () => {
      const res = await fetchDashboard(`${dashboard}/api/catalogue`);
      expect(res.status).toBe(200);
      expect(typeof ((await res.json()) as { count: unknown }).count).toBe("number");
    }));
  it("the same data over the public API needs the token", async () => {
    expect((await fetch(`${api}/catalogue`)).status).toBe(401);
  });
});
