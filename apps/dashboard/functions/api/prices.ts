import { PricePointSchema, type PrivateApi } from "@cardstats/core";
import { z } from "zod";

interface Env {
  // docs/adr/0002-cloudflare-hosting.md
  API: Pick<PrivateApi, "priceHistory">;
}

const ProductIdSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive());

export const onRequestGet = async ({ env, request }: { env: Env; request: Request }): Promise<Response> => {
  const product = ProductIdSchema.safeParse(new URL(request.url).searchParams.get("product"));
  if (!product.success) return Response.json({ error: "product must be a Cardmarket product id" }, { status: 400 });
  try {
    return Response.json(z.array(PricePointSchema).parse(await env.API.priceHistory(product.data)));
  } catch (error) {
    console.error("price history failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
