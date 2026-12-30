import type { Article, CatalogueSummary, PrivateApi } from "@cardstats/core";
import { WorkerEntrypoint } from "cloudflare:workers";
import { catalogueSummary, handleRequest, rebuildStock, stock, type Env } from "./api";

// docs/adr/0002-cloudflare-hosting.md
export default class Api extends WorkerEntrypoint<Env> implements PrivateApi {
  override fetch(request: Request): Promise<Response> {
    return handleRequest(request, this.env);
  }

  catalogueSummary(): Promise<CatalogueSummary> {
    return catalogueSummary(this.env);
  }

  stock(): Promise<Article[]> {
    return stock(this.env);
  }

  rebuildStock(): Promise<void> {
    return rebuildStock(this.env);
  }
}
