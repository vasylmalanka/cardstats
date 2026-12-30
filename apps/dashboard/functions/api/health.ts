import { healthError, parseHealth } from "@cardstats/core";

interface Env {
  /** Service binding to the API Worker (see wrangler.jsonc): no URL or CORS to manage. */
  API: { fetch(url: string): Promise<Response> };
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    const res = await env.API.fetch("https://api/health");
    return Response.json(parseHealth(await res.text()), { status: res.status });
  } catch (error) {
    console.error("API health check failed", error);
    return Response.json(healthError(), { status: 502 });
  }
};
