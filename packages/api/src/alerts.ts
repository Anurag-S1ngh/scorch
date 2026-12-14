// Pre-practice alerts: 15 minutes before a team's usual start, push the forecast zone and its
// rules to every device the coach turned alerts on for. Runs from a cron (every 5 min in prod).
import { buildPushHTTPRequest } from "@pushforge/builder";
import type { Database } from "@scorch/db";
import { pushSubscriptions, teams } from "@scorch/db/schema/index";
import { eq } from "drizzle-orm";

import { getZone } from "./conditions";
import { PRE_PRACTICE_MIN } from "./practice";
import { todayIn, zonedTimeToUtc } from "./time";
import type { Activity, UilClass } from "./uil";

export interface Vapid {
	publicKey: string;
	/** JWK JSON of the P-256 private key. */
	privateKey: string;
	/** Contact the push services can reach (mailto: or https:). */
	contact: string;
}

type Team = typeof teams.$inferSelect;
type Subscription = typeof pushSubscriptions.$inferSelect;

const MIN = 60_000;
const ZONE_WORD = {
	green: "GREEN",
	yellow: "YELLOW",
	orange: "ORANGE",
	red: "RED",
	black: "BLACK",
} as const;

const localTime = (at: Date, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", {
		timeZone,
		hour: "numeric",
		minute: "2-digit",
	}).format(at);

/** The notification text for a practice at `start`, or null when there is no forecast. */
export async function alertFor(team: Team, start: Date, label = "Practice") {
	const z = await getZone(
		{
			latitude: team.latitude,
			longitude: team.longitude,
			uilClass: team.uilClass as UilClass,
		},
		team.activity as Activity,
		start,
	);
	if (!z) return null;
	const limit =
		z.maxPracticeMinutes === 0
			? "No outdoor practice."
			: z.maxPracticeMinutes
				? `Max ${z.maxPracticeMinutes / 60} h.`
				: "";
	const breaks = z.breaks
		? `${z.breaks.perHour} breaks/h × ${z.breaks.minutesEach} min.`
		: "";
	const cooling =
		z.coolingZoneRequired && z.zone !== "black" ? "Cooling tub required." : "";
	return {
		title: `${label} at ${localTime(start, team.timezone)}: ${ZONE_WORD[z.zone]} zone`,
		body: [`WBGT ~${Math.round(z.wbgtF)}°F (forecast).`, limit, breaks, cooling]
			.filter(Boolean)
			.join(" "),
		tag: `scorch-${team.id}`,
		data: { url: "/practice" },
	};
}

export type AlertPayload = NonNullable<Awaited<ReturnType<typeof alertFor>>>;

/** Sends one push. Returns false when the subscription is gone (and should be deleted). */
export async function sendPush(
	vapid: Vapid,
	sub: Subscription,
	payload: AlertPayload,
) {
	const { endpoint, headers, body } = await buildPushHTTPRequest({
		privateJWK: vapid.privateKey,
		subscription: {
			endpoint: sub.endpoint,
			keys: { p256dh: sub.p256dh, auth: sub.auth },
		},
		message: {
			payload,
			adminContact: vapid.contact,
			options: { ttl: 30 * 60, urgency: "high" },
		},
	});
	const res = await fetch(endpoint, { method: "POST", headers, body });
	if (res.status === 404 || res.status === 410) return false;
	if (!res.ok) throw new Error(`push service returned ${res.status}`);
	return true;
}

/** Whether a team's pre-practice alert should go out at `now` (0-15 min before start, once a day). */
export function alertDue(
	usualStartTime: string,
	timeZone: string,
	lastAlertDate: string | null,
	now: Date,
) {
	const date = todayIn(timeZone, now);
	const start = zonedTimeToUtc(date, usualStartTime, timeZone);
	const inWindow =
		now.getTime() >= start.getTime() - PRE_PRACTICE_MIN * MIN && now < start;
	return { due: inWindow && lastAlertDate !== date, date, start };
}

/** The cron job: alert every subscribed team whose usual start is 0-15 min away, once per day. */
export async function sendDueAlerts(
	db: Database,
	vapid: Vapid,
	now = new Date(),
) {
	const rows = await db
		.select({ sub: pushSubscriptions, team: teams })
		.from(pushSubscriptions)
		.innerJoin(teams, eq(pushSubscriptions.teamId, teams.id));
	let sent = 0;
	for (const { sub, team } of rows) {
		const { due, date, start } = alertDue(
			team.usualStartTime,
			team.timezone,
			sub.lastAlertDate,
			now,
		);
		if (!due) continue;
		try {
			const payload = await alertFor(team, start);
			if (!payload) continue;
			if (await sendPush(vapid, sub, payload)) {
				await db
					.update(pushSubscriptions)
					.set({ lastAlertDate: date })
					.where(eq(pushSubscriptions.id, sub.id));
				sent++;
			} else {
				await db
					.delete(pushSubscriptions)
					.where(eq(pushSubscriptions.id, sub.id));
			}
		} catch (e) {
			console.error("pre-practice alert failed", team.id, e);
		}
	}
	return sent;
}
