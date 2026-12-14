import type { Database } from "@scorch/db";

import type { Vapid } from "./alerts";

export type Context = {
	db: Database;
	/** WorkOS user id from a verified access token, or null when signed out. */
	userId: string | null;
	/** Web Push keys; null when alerts aren't configured. */
	vapid: Vapid | null;
};
