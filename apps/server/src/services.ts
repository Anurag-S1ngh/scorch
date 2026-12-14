import { type Database, createDb } from "@scorch/db";

import { ENV } from "./env.server";

export function getDb(): Database {
  return createDb(ENV);
}
