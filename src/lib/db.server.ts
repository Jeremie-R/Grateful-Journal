import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { requireEnv } from "@/lib/env.server";

let client: NeonQueryFunction<false, false> | undefined;

/** Tagged-template SQL client: interpolated values are sent as bound parameters. */
export function db() {
  return (client ??= neon(requireEnv("DATABASE_URL")));
}
