import type { Article, CatalogueSummary, PricePoint, PrivateApi, ProductMatch, Storage } from "@cardstats/core";
import { WorkerEntrypoint } from "cloudflare:workers";
import { catalogueSummary, handleRequest, priceHistory, rebuildStock, searchProducts, stock, storage, type Env } from "./api";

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

  searchProducts(text: string): Promise<ProductMatch[]> {
    return searchProducts(this.env, text);
  }

  priceHistory(idProduct: number): Promise<PricePoint[]> {
    return priceHistory(this.env, idProduct);
  }

  storage(): Promise<Storage> {
    return storage(this.env);
  }
}
