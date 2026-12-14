import type { Vapid } from "@scorch/api/alerts";
import { createDb, type Database } from "@scorch/db";

import { ENV } from "./env.server";

export function getDb(): Database {
	return createDb(ENV);
}

export function vapidFromEnv(): Vapid | null {
	if (!ENV.VAPID_PUBLIC_KEY || !ENV.VAPID_PRIVATE_KEY) return null;
	return {
		publicKey: ENV.VAPID_PUBLIC_KEY,
		privateKey: ENV.VAPID_PRIVATE_KEY,
		// shortcut: generic contact for push services; set VAPID_CONTACT to a real mailto:/https: before launch
		contact: ENV.VAPID_CONTACT || "https://scorch.invalid",
	};
}
