import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import type { DatabaseConfig } from "./config";
import { relations } from "./relations";

// The driver's default rewrites the host to `api.<region>`, which does not resolve for newer
// Neon hosts (`ep-….c-8.us-east-2…`). Every endpoint host serves SQL-over-HTTP at /sql itself.
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;

/** DNS failures mean the request never left this machine, so retrying cannot repeat a write. */
const isDnsFailure = (e: unknown) => /ENOTFOUND|getaddrinfo|lookup address/i.test(String((e as Error)?.message ?? e));

neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (e) {
      if (attempt >= 5 || !isDnsFailure(e)) throw e;
      await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
    }
  }
};

export function createDb(env: DatabaseConfig) {
  const sql = neon(env.DATABASE_URL || "");
  return drizzle({ client: sql, relations });
}

export type Database = ReturnType<typeof createDb>;
