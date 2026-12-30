import { CatalogueSummarySchema, type PrivateApi } from "@cardstats/core";

interface Env {
  /** Service binding to the API Worker's default entrypoint (ADR-0002). */
  API: PrivateApi;
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    // Checked again here: the API is deployed separately, so it may be a different version.
    return Response.json(CatalogueSummarySchema.parse(await env.API.catalogueSummary()));
  } catch (error) {
    console.error("catalogue summary failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
