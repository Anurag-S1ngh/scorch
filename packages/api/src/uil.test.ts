import { describe, expect, test } from "bun:test";

import { rulesFor, ZONES, zoneFor } from "./uil";

// Every boundary in the UIL "WBGT Activity Guidelines" chart: [last value of a zone, first value of the next]
const boundaries = {
	2: [
		[79.6, "green", 79.7, "yellow"],
		[84.6, "yellow", 84.7, "orange"],
		[87.6, "orange", 87.7, "red"],
		[89.7, "red", 89.8, "black"],
	],
	3: [
		[81.9, "green", 82.0, "yellow"],
		[86.9, "yellow", 87.0, "orange"],
		[90.0, "orange", 90.1, "red"],
		[92.0, "red", 92.1, "black"],
	],
} as const;

describe("zoneFor matches the UIL chart at every boundary", () => {
	for (const cls of [2, 3] as const) {
		for (const [below, belowZone, at, atZone] of boundaries[cls]) {
			test(`Class ${cls}: ${below} is ${belowZone}, ${at} is ${atZone}`, () => {
				expect(zoneFor(below, cls)).toBe(belowZone);
				expect(zoneFor(at, cls)).toBe(atZone);
			});
		}
	}

	test("readings round to tenths like the chart", () => {
		expect(zoneFor(79.65, 2)).toBe("yellow");
		expect(zoneFor(79.64, 2)).toBe("green");
		expect(zoneFor(60, 3)).toBe("green");
		expect(zoneFor(105, 3)).toBe("black");
	});
});

describe("rulesFor", () => {
	test("cooling zone required from yellow up, practice limits tighten", () => {
		expect(ZONES.map((z) => rulesFor(z, "other").coolingZoneRequired)).toEqual([
			false,
			true,
			true,
			true,
			true,
		]);
		expect(ZONES.map((z) => rulesFor(z, "other").maxPracticeMinutes)).toEqual([
			null,
			null,
			120,
			60,
			0,
		]);
	});

	test("red zone schedules 20 min of rest per hour", () => {
		const { breaks } = rulesFor("red", "band");
		expect((breaks?.perHour ?? 0) * (breaks?.minutesEach ?? 0)).toBe(20);
	});

	test("equipment rules only apply to football", () => {
		expect(rulesFor("orange", "football").rules.join(" ")).toContain(
			"shoulder pads",
		);
		expect(rulesFor("orange", "band").rules.join(" ")).not.toContain(
			"Football",
		);
		expect(rulesFor("red", "football").rules.join(" ")).toContain(
			"no conditioning",
		);
	});
});
