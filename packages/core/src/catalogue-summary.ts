import { z } from "zod";
import type { Article } from "./events";

export const CatalogueSummarySchema = z.object({
  count: z.int().nonnegative(),
  refreshedAt: z.iso.datetime().nullable(),
});
export type CatalogueSummary = z.infer<typeof CatalogueSummarySchema>;

export interface PrivateApi {
  catalogueSummary(): Promise<CatalogueSummary>;
  stock(): Promise<Article[]>;
  rebuildStock(): Promise<void>;
}
