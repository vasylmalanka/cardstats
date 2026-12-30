import type { CatalogueSummary, PrivateApi } from "@cardstats/core";
import { WorkerEntrypoint } from "cloudflare:workers";
import { catalogueSummary, handleRequest, type Env } from "./api";

// docs/adr/0002-cloudflare-hosting.md
export default class Api extends WorkerEntrypoint<Env> implements PrivateApi {
  override fetch(request: Request): Promise<Response> {
    return handleRequest(request, this.env);
  }

  catalogueSummary(): Promise<CatalogueSummary> {
    return catalogueSummary(this.env);
  }
}
