import { healthError, healthOk } from "@cardstats/core";

export interface Env {
  DB: D1Database;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && pathname === "/health") {
      try {
        const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'schema'").first<{
          value: string;
        }>();
        if (!row) return Response.json(healthError(), { status: 503 });
        return Response.json(healthOk(row.value));
      } catch {
        return Response.json(healthError(), { status: 503 });
      }
    }
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
