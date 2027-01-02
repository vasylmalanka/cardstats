import { ArticleSchema, type PrivateApi } from "@cardstats/core";
import { z } from "zod";

interface Env {
  // docs/adr/0002-cloudflare-hosting.md
  API: Pick<PrivateApi, "stock">;
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    return Response.json(z.array(ArticleSchema).parse(await env.API.stock()));
  } catch (error) {
    console.error("stock failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
