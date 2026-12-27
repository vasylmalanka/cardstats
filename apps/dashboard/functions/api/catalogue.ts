import type { CatalogueSummary } from "@cardstats/core";

interface Env {
  /** Service binding to the API Worker's default entrypoint; `catalogueSummary` is an RPC method (ADR-0002). */
  API: Fetcher & { catalogueSummary(): Promise<CatalogueSummary> };
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    return Response.json(await env.API.catalogueSummary());
  } catch {
    return Response.json({ status: "error" }, { status: 502 });
  }
};
