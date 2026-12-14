import { describe, expect, test } from "bun:test";

import type { HeatHour } from "./conditions";
import { minutesByZone, planDays, slotStats, windowZone } from "./planning";
import type { Zone } from "./uil";

const H = 3_600_000;
const TX = "America/Chicago";

/** Hourly series for one CDT day where each local hour has the zone `zoneAt(hour)`. */
function day(date: string, zoneAt: (localHour: number) => Zone): HeatHour[] {
	const midnightCdt = Date.parse(`${date}T05:00:00Z`);
	return Array.from({ length: 30 }, (_, h) => ({
		time: new Date(midnightCdt + h * H),
		wbgtF: 80,
		zoneWbgtF: 81,
		zone: zoneAt(h % 24),
	}));
}

// cool mornings, red early afternoon, orange late afternoon
const typical = (h: number): Zone =>
	h < 9
		? "green"
		: h < 12
			? "yellow"
			: h < 16
				? "red"
				: h < 19
					? "orange"
					: "yellow";

describe("windowZone", () => {
	test("takes the hottest zone over the practice's readings", () => {
		const hours = day("2026-08-18", typical);
		expect(windowZone(hours, Date.parse("2026-08-18T11:00:00Z"))).toBe("green"); // 6 AM CDT, readings 5:45-8 AM
		expect(windowZone(hours, Date.parse("2026-08-18T15:00:00Z"))).toBe("red"); // 10 AM, reaches noon
	});

	test("null when the window runs past the data", () => {
		expect(
			windowZone(
				day("2026-08-18", typical),
				Date.parse("2026-08-20T15:00:00Z"),
			),
		).toBeNull();
	});
});

describe("slotStats", () => {
	test("counts how often each slot hits red or black", () => {
		const hours = [
			...day("2026-08-17", typical),
			...day("2026-08-18", typical),
		];
		const [six, , , , ten] = slotStats(hours, ["2026-08-17", "2026-08-18"], TX);
		expect(six?.slot).toBe("06:00");
		expect(six?.redOrBlack).toBe(0);
		expect(ten?.slot).toBe("10:00");
		expect(ten?.redOrBlack).toBe(1);
		expect(ten?.days).toBe(2);
	});
});

describe("planDays", () => {
	test("suggests the earliest coolest slot when the usual one is hotter", () => {
		const [plan] = planDays(
			day("2026-08-18", typical),
			["2026-08-18"],
			TX,
			"13:00",
		);
		expect(plan?.usual).toBe("red");
		expect(plan?.better).toEqual({ slot: "06:00", zone: "green" });
	});

	test("no suggestion when the usual slot is already the coolest", () => {
		const [plan] = planDays(
			day("2026-08-18", typical),
			["2026-08-18"],
			TX,
			"06:00",
		);
		expect(plan?.better).toBeNull();
	});
});

describe("minutesByZone", () => {
	test("splits practice time between readings; the pre-practice reading covers the start", () => {
		const start = Date.parse("2026-08-18T14:00:00Z");
		const events = [
			{ type: "reading", at: start - 15 * 60_000, zone: "yellow" },
			{ type: "break_start", at: start + 10 * 60_000, zone: null },
			{ type: "reading", at: start + 30 * 60_000, zone: "orange" },
			{ type: "reading", at: start + 90 * 60_000, zone: "red" },
		];
		expect(minutesByZone(events, start, start + 100 * 60_000)).toEqual({
			green: 0,
			yellow: 30,
			orange: 60,
			red: 10,
			black: 0,
		});
	});
});
