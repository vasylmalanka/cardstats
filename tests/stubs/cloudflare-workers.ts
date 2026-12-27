// Unit-test stand-in for the `cloudflare:workers` runtime module (only the Workers runtime provides it).
export class WorkerEntrypoint<Env = unknown> {
  constructor(
    protected ctx: unknown,
    protected env: Env,
  ) {}
}
