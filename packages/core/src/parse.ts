import type { z } from "zod";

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

export function rejectDuplicateProducts(items: { idProduct: number }[], what: string): void {
  const seen = new Set<number>();
  for (const { idProduct } of items) {
    if (seen.has(idProduct)) throw new Error(`invalid ${what}: duplicate idProduct ${idProduct}`);
    seen.add(idProduct);
  }
}
