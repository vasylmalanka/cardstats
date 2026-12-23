import { expect, it } from "vitest";
import { accessHeaders } from "./access";

it("sends the service token when it is configured", () => {
  expect(accessHeaders({ CF_ACCESS_CLIENT_ID: "id", CF_ACCESS_CLIENT_SECRET: "secret" })).toEqual({
    "CF-Access-Client-Id": "id",
    "CF-Access-Client-Secret": "secret",
  });
});

it("sends nothing while the login is off (unset GitHub secrets arrive as empty strings)", () => {
  expect(accessHeaders({})).toEqual({});
  expect(accessHeaders({ CF_ACCESS_CLIENT_ID: "", CF_ACCESS_CLIENT_SECRET: "" })).toEqual({});
});

it("refuses half a token", () => {
  expect(() => accessHeaders({ CF_ACCESS_CLIENT_ID: "id" })).toThrow("CF_ACCESS_CLIENT_SECRET");
  expect(() => accessHeaders({ CF_ACCESS_CLIENT_SECRET: "secret" })).toThrow("CF_ACCESS_CLIENT_ID");
});
