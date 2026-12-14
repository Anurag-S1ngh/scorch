import { expect, test } from "bun:test";

import { todayIn, zonedTimeToUtc } from "./time";

const TX = "America/Chicago";

test("summer (CDT, UTC-5) and winter (CST, UTC-6) wall times convert to UTC", () => {
	expect(zonedTimeToUtc("2026-08-10", "16:00", TX).toISOString()).toBe(
		"2026-08-10T21:00:00.000Z",
	);
	expect(zonedTimeToUtc("2026-12-14", "07:30", TX).toISOString()).toBe(
		"2026-12-14T13:30:00.000Z",
	);
	expect(zonedTimeToUtc("2026-08-10", "23:30", TX).toISOString()).toBe(
		"2026-08-11T04:30:00.000Z",
	);
});

test("El Paso uses Mountain time", () => {
	expect(
		zonedTimeToUtc("2026-08-10", "16:00", "America/Denver").toISOString(),
	).toBe("2026-08-10T22:00:00.000Z");
});

test("todayIn uses the local date, not the UTC date", () => {
	expect(todayIn(TX, new Date("2026-08-11T03:00:00Z"))).toBe("2026-08-10");
});

test("rejects malformed input", () => {
	expect(() => zonedTimeToUtc("2026-8-1", "4pm", TX)).toThrow();
});
