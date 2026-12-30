import type { CatalogueSummary, PrivateApi } from "@cardstats/core";
import { WorkerEntrypoint } from "cloudflare:workers";
import { catalogueSummary, handleRequest, type Env } from "./api";

/**
 * The default entrypoint. Public HTTP can only ever reach `fetch()`, which needs the bearer token.
 * The other public methods are RPC: only a service binding (the dashboard's) can call them, so the
 * dashboard reads private data without holding the token. Never route HTTP to them (ADR-0002).
 */
export default class Api extends WorkerEntrypoint<Env> implements PrivateApi {
  override fetch(request: Request): Promise<Response> {
    return handleRequest(request, this.env);
  }

  catalogueSummary(): Promise<CatalogueSummary> {
    return catalogueSummary(this.env);
  }
}
