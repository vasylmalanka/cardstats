/** Shape of `GET /health`, shared by the API, the dashboard and the smoke/e2e tests. */
export interface HealthResponse {
  status: "ok" | "error";
  /** Value of the single row read from D1; absent when the database is unreachable. */
  db?: string;
}

export function healthOk(dbValue: string): HealthResponse {
  return { status: "ok", db: dbValue };
}

export function healthError(): HealthResponse {
  return { status: "error" };
}

export function isHealthy(body: unknown): body is HealthResponse & { status: "ok" } {
  return typeof body === "object" && body !== null && (body as HealthResponse).status === "ok";
}
