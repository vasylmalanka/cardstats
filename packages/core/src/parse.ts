import type { z } from "zod";

/** Parses JSON text from outside our code and checks it. Throws an error naming `what` and the first bad field. */
export function parseJson<S extends z.ZodType>(schema: S, text: string, what: string): z.output<S> {
  const result = check(schema, text, what);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  const where = issue?.path.length ? ` at ${issue.path.join(".")}` : "";
  throw new Error(`invalid ${what}${where}: ${issue?.message ?? "no details"}`);
}

function check<S extends z.ZodType>(schema: S, text: string, what: string): z.ZodSafeParseResult<z.output<S>> {
  try {
    return schema.safeParse(JSON.parse(text));
  } catch {
    throw new Error(`invalid ${what}: not JSON`);
  }
}
