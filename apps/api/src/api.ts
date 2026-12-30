import {
  CatalogueSummarySchema,
  GAME,
  REFRESHED_KEY,
  healthError,
  healthOk,
  type CatalogueSummary,
} from "@cardstats/core";
import { z } from "zod";
import { isAuthorized } from "./auth";

export interface Env {
  DB: D1Database;
  /** Owner's bearer API token, a Worker secret (see scripts/owner-access-wizard.sh). */
  API_TOKEN?: string;
}

const MetaRowSchema = z.object({ value: z.string() });

/** Product count and time of the last successful catalogue import. */
export async function catalogueSummary({ DB }: Env): Promise<CatalogueSummary> {
  const row = await DB.prepare(
    "SELECT (SELECT COUNT(*) FROM products WHERE game = ?) AS count, (SELECT value FROM meta WHERE key = ?) AS refreshedAt",
  )
    .bind(GAME, REFRESHED_KEY)
    .first();
  return CatalogueSummarySchema.parse(row);
}

async function health({ DB }: Env): Promise<Response> {
  try {
    const row = await DB.prepare("SELECT value FROM meta WHERE key = 'schema'").first();
    return Response.json(healthOk(MetaRowSchema.parse(row).value));
  } catch (error) {
    console.error("health check failed", error);
    return Response.json(healthError(), { status: 503 });
  }
}

/** Everything public HTTP can reach. */
export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const isGet = request.method === "GET";
  // /health is the one public route: it reveals only up/down, and the
  // credential-less smoke and e2e checks rely on it.
  if (isGet && pathname === "/health") return health(env);
  if (!(await isAuthorized(request, env.API_TOKEN))) {
    return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
  }
  // Lets the owner (and the wizard) check a token without touching data.
  if (isGet && pathname === "/auth/check") return Response.json({ status: "ok" });
  if (isGet && pathname === "/catalogue") return Response.json(await catalogueSummary(env));
  return new Response("Not found", { status: 404 });
}
