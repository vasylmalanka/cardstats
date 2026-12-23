import { healthError, healthOk } from "@cardstats/core";
import { isAuthorized } from "./auth";

export interface Env {
  DB: D1Database;
  /** Owner's bearer API token, a Worker secret (see scripts/owner-access-wizard.sh). */
  API_TOKEN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    // /health is the one public route: it reveals only up/down, and the
    // credential-less smoke and e2e checks rely on it.
    const isHealth = request.method === "GET" && pathname === "/health";
    if (!isHealth && !(await isAuthorized(request, env.API_TOKEN))) {
      return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
    }
    if (isHealth) {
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
    // Lets the owner (and the wizard) check a token without touching data.
    if (request.method === "GET" && pathname === "/auth/check") return Response.json({ status: "ok" });
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
