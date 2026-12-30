import { z } from "zod";

/** What the dashboard shows about the Product Catalogue. */
export const CatalogueSummarySchema = z.object({
  count: z.int().nonnegative(),
  /** Time of the last successful import, or null if none has run yet. */
  refreshedAt: z.iso.datetime().nullable(),
});
export type CatalogueSummary = z.infer<typeof CatalogueSummarySchema>;

/** The API's private entrance: the RPC methods the dashboard may call over its service binding (ADR-0002). */
export interface PrivateApi {
  catalogueSummary(): Promise<CatalogueSummary>;
}
