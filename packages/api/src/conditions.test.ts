import { expect, test } from "bun:test";

import { type HeatHour, hourAt } from "./conditions";

const hour = (iso: string): HeatHour => ({
	time: new Date(iso),
	wbgtF: 80,
	zoneWbgtF: 81,
	zone: "yellow",
});

test("hourAt picks the nearest hour within 45 minutes", () => {
	const hours = [hour("2026-08-10T20:00:00Z"), hour("2026-08-10T21:00:00Z")];
	expect(
		hourAt(hours, new Date("2026-08-10T20:40:00Z"))?.time.toISOString(),
	).toBe("2026-08-10T21:00:00.000Z");
	expect(
		hourAt(hours, new Date("2026-08-10T20:10:00Z"))?.time.toISOString(),
	).toBe("2026-08-10T20:00:00.000Z");
	expect(
		hourAt(hours, new Date("2026-08-10T21:45:00Z"))?.time.toISOString(),
	).toBe("2026-08-10T21:00:00.000Z");
	expect(hourAt(hours, new Date("2026-08-10T22:46:00Z"))).toBeNull();
	expect(hourAt([], new Date())).toBeNull();
});
