import { CatalogueSummarySchema, type PrivateApi } from "@cardstats/core";

interface Env {
  // docs/adr/0002-cloudflare-hosting.md
  API: Pick<PrivateApi, "catalogueSummary">;
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    return Response.json(CatalogueSummarySchema.parse(await env.API.catalogueSummary()));
  } catch (error) {
    console.error("catalogue summary failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
