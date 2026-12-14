import { sendDueAlerts } from "@scorch/api/alerts";

import { getDb, vapidFromEnv } from "./services";

/** Cron job: pre-practice alerts. Cloudflare runs it every 5 min; dev runs it every minute. */
export async function runScheduled() {
	const vapid = vapidFromEnv();
	if (!vapid) return 0;
	return sendDueAlerts(getDb(), vapid);
}
