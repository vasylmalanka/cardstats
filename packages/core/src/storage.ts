import { z } from "zod";

const FREE_DATABASE_BYTES = 500_000_000;
const WARN_AT_SHARE = 0.8;

export const StorageSchema = z.object({
  usedBytes: z.int().positive(),
  limitBytes: z.int().positive(),
  level: z.enum(["ok", "nearly-full"]),
});
export type Storage = z.infer<typeof StorageSchema>;

export function storageOf(usedBytes: number): Storage {
  return {
    usedBytes,
    limitBytes: FREE_DATABASE_BYTES,
    level: usedBytes >= FREE_DATABASE_BYTES * WARN_AT_SHARE ? "nearly-full" : "ok",
  };
}
