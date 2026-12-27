import { WorkerEntrypoint } from "cloudflare:workers";
import { GAME, REFRESHED_KEY, healthError, healthOk, type CatalogueSummary } from "@cardstats/core";
import { isAuthorized } from "./auth";

export interface Env {
  DB: D1Database;
  /** Owner's bearer API token, a Worker secret (see scripts/owner-access-wizard.sh). */
  API_TOKEN?: string;
}

/**
 * The default entrypoint. Public HTTP can only ever reach `fetch()`, which needs the bearer token.
 * Public methods below are RPC: only a service binding (the dashboard's) can call them, so the
 * dashboard reads private data without holding the token. Never route HTTP to them (ADR-0002).
 */
export class Api extends WorkerEntrypoint<Env> {
  /** RPC (private entrance): product count and time of the last successful catalogue import. */
  async catalogueSummary(): Promise<CatalogueSummary> {
    const row = await this.env.DB.prepare(
      "SELECT (SELECT COUNT(*) FROM products WHERE game = ?) AS n, (SELECT value FROM meta WHERE key = ?) AS refreshed",
    )
      .bind(GAME, REFRESHED_KEY)
      .first<{ n: number; refreshed: string | null }>();
    return { count: row?.n ?? 0, refreshedAt: row?.refreshed ?? null };
  }

  async fetch(request: Request): Promise<Response> {
    const env = this.env;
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
    if (request.method === "GET" && pathname === "/catalogue") return Response.json(await this.catalogueSummary());
    return new Response("Not found", { status: 404 });
  }
}

export default Api;
