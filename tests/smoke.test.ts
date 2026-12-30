import { describe, expect, it } from "vitest";
import { parseHealth } from "@cardstats/core";
import { fetchDashboard } from "./access";
import { eventually } from "./eventually";

// Runs against production after every deploy (API_URL, DASHBOARD_URL).
// SMOKE_FORCE_FAIL=1 (repo variable) makes it fail on purpose to verify rollback.
const api = process.env.API_URL;
const dashboard = process.env.DASHBOARD_URL;

describe("production smoke", () => {
  it("has target URLs", () => {
    expect(api, "API_URL").toBeTruthy();
    expect(dashboard, "DASHBOARD_URL").toBeTruthy();
  });
  it("API /health is ok and reads D1", () =>
    eventually(async () => {
      const res = await fetch(`${api}/health`);
      expect(res.status).toBe(200);
      expect(parseHealth(await res.text()).status).toBe("ok");
    }));
  it("dashboard serves the page and sees a healthy API", () =>
    eventually(async () => {
      const page = await fetchDashboard(`${dashboard}/`);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain("Cardstats");
      const res = await fetchDashboard(`${dashboard}/api/health`);
      expect(parseHealth(await res.text()).status).toBe("ok");
    }));
  it("deliberate failure switch is off", () => {
    expect(process.env.SMOKE_FORCE_FAIL ?? "").not.toBe("1");
  });
});
