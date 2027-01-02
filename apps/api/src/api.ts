import {
  ArticleSchema,
  CatalogueSummarySchema,
  EventSchema,
  GAME,
  PricePointSchema,
  ProductMatchSchema,
  REFRESHED_KEY,
  healthError,
  healthOk,
  applyEvent,
  parseEvent,
  parseJson,
  projectStock,
  storageOf,
  type Article,
  type CatalogueSummary,
  type PricePoint,
  type ProductMatch,
  type Storage,
} from "@cardstats/core";
import { z } from "zod";
import { isAuthorized } from "./auth";

export interface Env {
  DB: D1Database;
  API_TOKEN?: string;
}

const MetaRowSchema = z.object({ value: z.string() });

export async function catalogueSummary({ DB }: Env): Promise<CatalogueSummary> {
  const row = await DB.prepare(
    "SELECT (SELECT COUNT(*) FROM products WHERE game = ?) AS count, (SELECT value FROM meta WHERE key = ?) AS refreshedAt",
  )
    .bind(GAME, REFRESHED_KEY)
    .first();
  return CatalogueSummarySchema.parse(row);
}

const ARTICLE_COLUMNS =
  "article_id AS articleId, id_product AS idProduct, condition, language, finish, quantity, price_cents AS priceCents";
const StockRowsSchema = z.array(ArticleSchema);
const EventRowSchema = z.object({ body: z.string() });

export async function stock({ DB }: Env): Promise<Article[]> {
  const { results } = await DB.prepare(`SELECT ${ARTICLE_COLUMNS} FROM stock_articles ORDER BY article_id`).all();
  return StockRowsSchema.parse(results);
}

function writeArticle({ DB }: Env, articleId: number, article: Article | null): D1PreparedStatement {
  if (!article) return DB.prepare("DELETE FROM stock_articles WHERE article_id = ?").bind(articleId);
  return DB.prepare(
    "INSERT OR REPLACE INTO stock_articles (article_id, id_product, condition, language, finish, quantity, price_cents) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).bind(
    article.articleId,
    article.idProduct,
    article.condition,
    article.language,
    article.finish,
    article.quantity,
    article.priceCents,
  );
}

export type Appended = { status: "appended"; id: number } | { status: "invalid"; reason: string };

export async function appendEvent(env: Env, text: string): Promise<Appended> {
  let event;
  try {
    event = parseEvent(text);
  } catch (error) {
    return { status: "invalid", reason: error instanceof Error ? error.message : "invalid event" };
  }
  const row = await env.DB.prepare(`SELECT ${ARTICLE_COLUMNS} FROM stock_articles WHERE article_id = ?`)
    .bind(event.articleId)
    .first();
  const applied = applyEvent(row === null ? undefined : ArticleSchema.parse(row), event);
  if (applied.status === "rejected") return { status: "invalid", reason: applied.reason };
  const [inserted] = await env.DB.batch([
    env.DB.prepare("INSERT INTO events (type, occurred_at, recorded_at, body) VALUES (?, ?, ?, ?) RETURNING id")
      .bind(event.type, event.occurredAt, new Date().toISOString(), JSON.stringify(event)),
    writeArticle(env, event.articleId, applied.article),
  ]);
  return { status: "appended", id: z.tuple([z.object({ id: z.int().positive() })]).parse(inserted?.results)[0].id };
}

export async function rebuildStock(env: Env): Promise<void> {
  const { results } = await env.DB.prepare("SELECT body FROM events ORDER BY id").all();
  const events = z.array(EventRowSchema).parse(results).map(({ body }) => parseJson(EventSchema, body, "stored event"));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM stock_articles"),
    ...projectStock(events).map((article) => writeArticle(env, article.articleId, article)),
  ]);
}

const MAX_MATCHES = 50;

export async function searchProducts({ DB }: Env, text: string): Promise<ProductMatch[]> {
  const { results } = await DB.prepare(
    "SELECT id_product AS idProduct, name FROM products WHERE game = ? AND instr(lower(name), lower(?)) > 0 ORDER BY name, id_product LIMIT ?",
  )
    .bind(GAME, text, MAX_MATCHES)
    .all();
  return z.array(ProductMatchSchema).parse(results);
}

export async function priceHistory({ DB }: Env, idProduct: number): Promise<PricePoint[]> {
  const { results } = await DB.prepare(
    "SELECT day, avg_cents AS avgCents, low_cents AS lowCents, avg7_cents AS avg7Cents FROM prices WHERE id_product = ? ORDER BY day",
  )
    .bind(idProduct)
    .all();
  return z.array(PricePointSchema).parse(results);
}

const DatabaseSizeSchema = z.object({ size_after: z.int().positive() });

export async function storage({ DB }: Env): Promise<Storage> {
  const { meta } = await DB.prepare("SELECT 1").run();
  return storageOf(DatabaseSizeSchema.parse(meta).size_after);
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

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const isGet = request.method === "GET";
  if (isGet && pathname === "/health") return health(env);
  if (!(await isAuthorized(request, env.API_TOKEN))) {
    return new Response("Unauthorized", { status: 401, headers: { "www-authenticate": "Bearer" } });
  }
  if (isGet && pathname === "/auth/check") return Response.json({ status: "ok" });
  if (isGet && pathname === "/stock") return Response.json(await stock(env));
  if (request.method === "POST" && pathname === "/events") {
    const appended = await appendEvent(env, await request.text());
    if (appended.status === "invalid") return Response.json({ error: appended.reason }, { status: 400 });
    return Response.json({ id: appended.id }, { status: 201 });
  }
  if (isGet && pathname === "/catalogue") return Response.json(await catalogueSummary(env));
  return new Response("Not found", { status: 404 });
}
