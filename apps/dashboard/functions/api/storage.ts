import { StorageSchema, type PrivateApi } from "@cardstats/core";

interface Env {
  // docs/adr/0002-cloudflare-hosting.md
  API: Pick<PrivateApi, "storage">;
}

export const onRequestGet = async ({ env }: { env: Env }): Promise<Response> => {
  try {
    return Response.json(StorageSchema.parse(await env.API.storage()));
  } catch (error) {
    console.error("storage failed", error);
    return Response.json({ status: "error" }, { status: 502 });
  }
};
