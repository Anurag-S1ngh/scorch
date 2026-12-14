import type { Context as ApiContext } from "@scorch/api/context";
import type { Context as HonoContext } from "hono";

import { userIdFromRequest } from "./auth";
import { getDb, vapidFromEnv } from "./services";

export type CreateContextOptions = {
	context: HonoContext;
};

export async function createContext(
	options: CreateContextOptions,
): Promise<ApiContext> {
	const db = await getDb();
	return {
		db,
		userId: await userIdFromRequest(options.context.req.raw),
		vapid: vapidFromEnv(),
	};
}

export type Context = Awaited<ReturnType<typeof createContext>>;
