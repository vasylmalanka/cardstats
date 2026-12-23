import { healthError } from "@cardstats/core";

interface Env {
  /** Service binding to the API Worker (see wrangler.jsonc): no URL or CORS to manage. */
  API: Fetcher;
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    const res = await env.API.fetch("https://api/health");
    return new Response(res.body, { status: res.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json(healthError(), { status: 502 });
  }
};
