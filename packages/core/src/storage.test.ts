import { expect, it } from "vitest";
import { storageOf } from "./storage";

it("warns once 80% of the free 500 MB is used", () => {
  expect(storageOf(399_999_999).level).toBe("ok");
  expect(storageOf(400_000_000)).toEqual({ usedBytes: 400_000_000, limitBytes: 500_000_000, level: "nearly-full" });
});
