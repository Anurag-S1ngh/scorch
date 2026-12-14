import { describe, expect, test } from "bun:test";

import type { HeatHour } from "./conditions";
import {
	breakPhaseAt,
	eventsBetween,
	practiceState,
	readingTimeAt,
	readingTimesUntil,
} from "./practice";
import type { Zone } from "./uil";

const MIN = 60_000;
const START = Date.parse("2026-08-10T21:00:00Z"); // 4 PM CDT

// Hourly series on the hour: zones by hour offset from START (-1h .. +3h)
function series(zones: Zone[]): HeatHour[] {
	return zones.map((zone, i) => ({
		time: new Date(START + (i - 1) * 60 * MIN),
		wbgtF: 80 + i,
		zoneWbgtF: 81 + i,
		zone,
	}));
}

describe("reading schedule", () => {
	test("pre-practice reading 15 min before start, then every 30 min", () => {
		expect(readingTimeAt(START, START - 20 * MIN)).toBe(START - 15 * MIN);
		expect(readingTimeAt(START, START + 29 * MIN)).toBe(START - 15 * MIN);
		expect(readingTimeAt(START, START + 30 * MIN)).toBe(START + 30 * MIN);
		expect(readingTimeAt(START, START + 95 * MIN)).toBe(START + 90 * MIN);
		expect(readingTimesUntil(START, START + 60 * MIN)).toEqual([
			START - 15 * MIN,
			START + 30 * MIN,
			START + 60 * MIN,
		]);
	});
});

describe("break timer", () => {
	test("4 x 4 min: 11 min work then 4 min rest, repeating", () => {
		const b = { perHour: 4, minutesEach: 4 };
		expect(breakPhaseAt(0, b)).toEqual({
			phase: "work",
			remainingMs: 11 * MIN,
		});
		expect(breakPhaseAt(11 * MIN, b)).toEqual({
			phase: "rest",
			remainingMs: 4 * MIN,
		});
		expect(breakPhaseAt(15 * MIN, b)).toEqual({
			phase: "work",
			remainingMs: 11 * MIN,
		});
	});

	test("red zone 4 x 5 min adds up to 20 min of rest per hour", () => {
		let rest = 0;
		for (let m = 0; m < 60; m++)
			if (
				breakPhaseAt(m * MIN, { perHour: 4, minutesEach: 5 }).phase === "rest"
			)
				rest++;
		expect(rest).toBe(20);
	});
});

describe("practiceState", () => {
	test("orange then red: rules tighten and the 1-hour limit stops practice", () => {
		// hour -1 orange covers the pre-practice reading; +1h red
		const hours = series(["orange", "orange", "red", "red", "red"]);
		const early = practiceState(hours, "football", START, START + 10 * MIN);
		expect(early.zone).toBe("orange");
		expect(early.maxPracticeMinutes).toBe(120);
		expect(early.rules?.rules.join(" ")).toContain("shoulder pads");

		const later = practiceState(hours, "football", START, START + 60 * MIN);
		expect(later.zone).toBe("red");
		expect(later.maxPracticeMinutes).toBe(60);
		expect(later.mustStop).toBe(true);
		expect(later.breakPhase).toBeNull();
	});

	test("a cooler reading never extends the practice limit", () => {
		const hours = series(["red", "red", "green", "green", "green"]);
		const s = practiceState(hours, "other", START, START + 70 * MIN);
		expect(s.zone).toBe("green");
		expect(s.maxPracticeMinutes).toBe(60);
		expect(s.mustStop).toBe(true);
	});

	test("black zone means stop, before practice even starts", () => {
		const s = practiceState(
			series(["black", "black", "black", "black", "black"]),
			"band",
			START,
			START - 10 * MIN,
		);
		expect(s.mustStop).toBe(true);
	});

	test("no weather data: no zone, no rules", () => {
		const s = practiceState([], "other", START, START + 5 * MIN);
		expect(s.zone).toBeNull();
		expect(s.rules).toBeNull();
		expect(s.mustStop).toBe(false);
	});
});

describe("eventsBetween", () => {
	const hours = series(["yellow", "yellow", "orange", "orange", "orange"]);
	test("first tick logs the pre-practice reading", () => {
		const s = practiceState(hours, "other", START, START - 15 * MIN);
		const ev = eventsBetween(null, s, START - 15 * MIN);
		expect(ev).toEqual([
			{
				type: "reading",
				at: START - 15 * MIN,
				wbgtF: 81,
				zoneWbgtF: 82,
				zone: "yellow",
			},
		]);
	});

	test("a re-check that changes zone logs a reading and a zone change", () => {
		const a = practiceState(hours, "other", START, START + 29 * MIN);
		const b = practiceState(hours, "other", START, START + 60 * MIN);
		const types = eventsBetween(a, b, START + 60 * MIN).map((e) => e.type);
		expect(types).toEqual(["reading", "zone_change"]);
	});

	test("work to rest and back logs break start and end", () => {
		const work = practiceState(hours, "other", START, START + 15 * MIN); // yellow: 3 x 4, 16 min work
		const rest = practiceState(hours, "other", START, START + 17 * MIN);
		const back = practiceState(hours, "other", START, START + 20 * MIN);
		expect(
			eventsBetween(work, rest, START + 17 * MIN).map((e) => e.type),
		).toEqual(["break_start"]);
		expect(
			eventsBetween(rest, back, START + 20 * MIN).map((e) => e.type),
		).toEqual(["break_end"]);
	});
});
