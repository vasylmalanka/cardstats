import { ProductMatchSchema, type PrivateApi } from "@cardstats/core";
import { z } from "zod";

interface Env {
  // docs/adr/0002-cloudflare-hosting.md
  API: Pick<PrivateApi, "searchProducts">;
}

const SearchSchema = z.string().trim().min(2).max(100);

export const onRequestGet = async ({ env, request }: { env: Env; request: Request }): Promise<Response> => {
  const search = SearchSchema.safeParse(new URL(request.url).searchParams.get("search"));
  if (!search.success) return Response.json({ error: "search needs 2 to 100 characters" }, { status: 400 });
  try {
    return Response.json(z.array(ProductMatchSchema).parse(await env.API.searchProducts(search.data)));
  } catch (error) {
    console.error("product search failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
