/** What the dashboard shows about the Product Catalogue. */
export interface CatalogueSummary {
  count: number;
  /** ISO time of the last successful import, or null if none has run yet. */
  refreshedAt: string | null;
}
