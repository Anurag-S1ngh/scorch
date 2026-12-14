// Practice clock: given the hourly heat series, the practice start and "now", what does the
// coach have to do right now? Pure functions so live mode and replay mode share one engine.
import { type HeatHour, hourAt } from "./conditions";
import { type Activity, rulesFor, type Zone, type ZoneRules } from "./uil";

const MIN = 60_000;
/** UIL: read WBGT within 15 min before practice, then every 30 min during practice. */
export const PRE_PRACTICE_MIN = 15;
export const READING_INTERVAL_MIN = 30;

export type BreakPhase = { phase: "work" | "rest"; remainingMs: number };

export interface PracticeState {
	/** When the reading in effect was (or is due to be) taken. */
	readingAt: number;
	nextReadingAt: number;
	reading: HeatHour | null;
	zone: Zone | null;
	rules: ZoneRules | null;
	elapsedMs: number;
	/** Strictest limit seen so far; a cooler reading never extends practice (UIL FAQ). */
	maxPracticeMinutes: number | null;
	/** True when practice must stop: black zone or time limit reached. */
	mustStop: boolean;
	breakPhase: BreakPhase | null;
}

/** The reading in effect at `now`: the pre-practice one until the first 30-min re-check. */
export function readingTimeAt(startMs: number, nowMs: number) {
	const interval = READING_INTERVAL_MIN * MIN;
	if (nowMs < startMs + interval) return startMs - PRE_PRACTICE_MIN * MIN;
	return startMs + Math.floor((nowMs - startMs) / interval) * interval;
}

/** Every reading taken from the pre-practice check up to and including `untilMs`. */
export function readingTimesUntil(startMs: number, untilMs: number) {
	const times = [startMs - PRE_PRACTICE_MIN * MIN];
	for (
		let t = startMs + READING_INTERVAL_MIN * MIN;
		t <= untilMs;
		t += READING_INTERVAL_MIN * MIN
	)
		times.push(t);
	return times;
}

/**
 * Work/rest phase within the hour. Breaks are spread evenly: with 4 breaks of 4 min,
 * each 15-min segment is 11 min work then 4 min rest.
 */
export function breakPhaseAt(
	elapsedMs: number,
	breaks: { perHour: number; minutesEach: number },
): BreakPhase {
	const segment = (60 / breaks.perHour) * MIN;
	const work = segment - breaks.minutesEach * MIN;
	const pos = elapsedMs % segment;
	return pos < work
		? { phase: "work", remainingMs: work - pos }
		: { phase: "rest", remainingMs: segment - pos };
}

export function practiceState(
	hours: HeatHour[],
	activity: Activity,
	startMs: number,
	nowMs: number,
): PracticeState {
	const readingAt = readingTimeAt(startMs, nowMs);
	const nextReadingAt =
		readingAt < startMs
			? startMs + READING_INTERVAL_MIN * MIN
			: readingAt + READING_INTERVAL_MIN * MIN;
	const reading = hourAt(hours, new Date(readingAt));
	const zone = reading?.zone ?? null;
	const rules = zone ? rulesFor(zone, activity) : null;
	const elapsedMs = Math.max(0, nowMs - startMs);

	let maxPracticeMinutes: number | null = null;
	for (const t of readingTimesUntil(startMs, readingAt)) {
		const z = hourAt(hours, new Date(t))?.zone;
		const limit = z ? rulesFor(z, activity).maxPracticeMinutes : null;
		if (limit !== null)
			maxPracticeMinutes =
				maxPracticeMinutes === null
					? limit
					: Math.min(maxPracticeMinutes, limit);
	}

	const mustStop =
		zone === "black" ||
		(maxPracticeMinutes !== null && elapsedMs >= maxPracticeMinutes * MIN);
	const breakPhase =
		rules?.breaks && !mustStop && nowMs >= startMs
			? breakPhaseAt(elapsedMs, rules.breaks)
			: null;

	return {
		readingAt,
		nextReadingAt,
		reading,
		zone,
		rules,
		elapsedMs,
		maxPracticeMinutes,
		mustStop,
		breakPhase,
	};
}

export type PracticeEventType =
	"reading" | "zone_change" | "break_start" | "break_end";

export interface PracticeEventInput {
	type: PracticeEventType;
	at: number;
	wbgtF?: number;
	zoneWbgtF?: number;
	zone?: Zone;
}

/** Log entries implied by moving from one state to the next (each tick of the practice clock at `nowMs`). */
export function eventsBetween(
	prev: PracticeState | null,
	next: PracticeState,
	nowMs: number,
): PracticeEventInput[] {
	const events: PracticeEventInput[] = [];
	if (next.reading && prev?.readingAt !== next.readingAt) {
		const r = next.reading;
		events.push({
			type: "reading",
			at: next.readingAt,
			wbgtF: r.wbgtF,
			zoneWbgtF: r.zoneWbgtF,
			zone: r.zone,
		});
		if (prev?.zone && prev.zone !== r.zone)
			events.push({
				type: "zone_change",
				at: next.readingAt,
				wbgtF: r.wbgtF,
				zoneWbgtF: r.zoneWbgtF,
				zone: r.zone,
			});
	}
	const before = prev?.breakPhase?.phase;
	const after = next.breakPhase?.phase;
	if (before === "work" && after === "rest")
		events.push({ type: "break_start", at: nowMs });
	if (before === "rest" && after !== "rest")
		events.push({ type: "break_end", at: nowMs });
	return events;
}
