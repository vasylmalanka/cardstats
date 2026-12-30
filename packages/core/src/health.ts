import { z } from "zod";
import { parseJson } from "./parse";

/** Shape of `GET /health`, shared by the API, the dashboard and the smoke/e2e tests. */
export const HealthResponseSchema = z.discriminatedUnion("status", [
  /** `db` is the value of the single row read from D1. */
  z.object({ status: z.literal("ok"), db: z.string() }),
  z.object({ status: z.literal("error") }),
]);
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export function healthOk(dbValue: string): HealthResponse {
  return { status: "ok", db: dbValue };
}

export function healthError(): HealthResponse {
  return { status: "error" };
}

export function parseHealth(text: string): HealthResponse {
  return parseJson(HealthResponseSchema, text, "health response");
}
