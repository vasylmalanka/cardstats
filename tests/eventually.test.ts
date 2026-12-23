import { expect, it } from "vitest";
import { eventually } from "./eventually";

it("retries until the check passes", async () => {
  let attempts = 0;
  await eventually(async () => expect(++attempts).toBe(3), 1_000, 1);
  expect(attempts).toBe(3);
});

it("fails with the last error once time is up", async () => {
  await expect(eventually(() => Promise.reject(new Error("still down")), 5, 1)).rejects.toThrow("still down");
});
