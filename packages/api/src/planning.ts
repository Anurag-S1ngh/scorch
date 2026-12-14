// Planning: which start times are safe? Shared by the pre-season stats (10 years of history),
// the "Move it?" suggestion (NWS forecast) and the weekly heat-load card (practice logs).
import { type HeatHour, hourAt } from "./conditions";
import { readingTimesUntil } from "./practice";
import { zonedTimeToUtc } from "./time";
import { ZONES, type Zone } from "./uil";

const MIN = 60_000;
/** Typical practice length used for planning. */
export const PLAN_MINUTES = 120;
/** Start times compared when looking for a cooler slot, local time. */
export const SLOTS = Array.from(
	{ length: 14 },
	(_, i) => `${String(i + 6).padStart(2, "0")}:00`,
); // 06:00-19:00

const worse = (a: Zone, b: Zone) =>
	ZONES.indexOf(a) >= ZONES.indexOf(b) ? a : b;

/**
 * Hottest zone a practice starting at `startMs` would see at its UIL readings (15 min before,
 * then every 30 min). Null if any reading has no weather data.
 */
export function windowZone(
	hours: HeatHour[],
	startMs: number,
	minutes = PLAN_MINUTES,
): Zone | null {
	let hottest: Zone | null = null;
	for (const t of readingTimesUntil(startMs, startMs + minutes * MIN)) {
		const z = hourAt(hours, new Date(t))?.zone;
		if (!z) return null;
		hottest = hottest ? worse(hottest, z) : z;
	}
	return hottest;
}

export interface SlotStats {
	slot: string;
	days: number;
	byZone: Record<Zone, number>;
	/** Share of days (0-1) a 2-hour practice from this slot reached red or black. */
	redOrBlack: number;
}

/** For each start slot, how often a practice on each of `dates` reached each zone. */
export function slotStats(
	hours: HeatHour[],
	dates: string[],
	timeZone: string,
	slots = SLOTS,
): SlotStats[] {
	return slots.map((slot) => {
		const byZone = {
			green: 0,
			yellow: 0,
			orange: 0,
			red: 0,
			black: 0,
		} as Record<Zone, number>;
		let days = 0;
		for (const date of dates) {
			const z = windowZone(
				hours,
				zonedTimeToUtc(date, slot, timeZone).getTime(),
			);
			if (!z) continue;
			byZone[z]++;
			days++;
		}
		return {
			slot,
			days,
			byZone,
			redOrBlack: days ? (byZone.red + byZone.black) / days : 0,
		};
	});
}

export interface DayPlan {
	date: string;
	usual: Zone | null;
	/** A start time with a cooler hottest zone than the usual slot, if there is one. */
	better: { slot: string; zone: Zone } | null;
}

/** For each date: the usual slot's hottest zone, and the coolest alternative slot (earliest on ties). */
export function planDays(
	hours: HeatHour[],
	dates: string[],
	timeZone: string,
	usualSlot: string,
	slots = SLOTS,
): DayPlan[] {
	return dates.map((date) => {
		const at = (slot: string) =>
			windowZone(hours, zonedTimeToUtc(date, slot, timeZone).getTime());
		const usual = at(usualSlot);
		let better: DayPlan["better"] = null;
		if (usual) {
			for (const slot of slots) {
				const z = at(slot);
				if (z && ZONES.indexOf(z) < ZONES.indexOf(better?.zone ?? usual))
					better = { slot, zone: z };
			}
		}
		return { date, usual, better };
	});
}

export interface LoggedEvent {
	type: string;
	at: Date | number;
	zone: string | null;
}

/** Minutes spent in each zone during one practice, from its logged readings. */
export function minutesByZone(
	events: LoggedEvent[],
	startedAt: number,
	endedAt: number,
) {
	const out = { green: 0, yellow: 0, orange: 0, red: 0, black: 0 } as Record<
		Zone,
		number
	>;
	const readings = events
		.filter(
			(e) =>
				e.type === "reading" &&
				e.zone &&
				(ZONES as readonly string[]).includes(e.zone),
		)
		.map((e) => ({ at: new Date(e.at).getTime(), zone: e.zone as Zone }))
		.sort((a, b) => a.at - b.at);
	readings.forEach((r, i) => {
		const from = Math.max(r.at, startedAt);
		const to = Math.min(readings[i + 1]?.at ?? endedAt, endedAt);
		if (to > from) out[r.zone] += (to - from) / MIN;
	});
	return out;
}
