import { storageOf, type PrivateApi } from "@cardstats/core";
import { describe, expect, it } from "vitest";
import { onRequestGet } from "./storage";

const storageWhen = (storage: PrivateApi["storage"]) => onRequestGet({ env: { API: { storage } } });

describe("dashboard /api/storage", () => {
  it("reads the storage level over the service binding", async () => {
    expect(await (await storageWhen(async () => storageOf(1000))).json()).toEqual(storageOf(1000));
  });
  it("502s when the API is unreachable or sends an impossible size", async () => {
    expect((await storageWhen(() => Promise.reject(new Error("down")))).status).toBe(502);
    expect((await storageWhen(async () => ({ ...storageOf(1000), usedBytes: -1 }))).status).toBe(502);
  });
});
