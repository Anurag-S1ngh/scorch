import { expect, test } from "bun:test";

import { expandNwsLayer, solarFromSkyCover } from "./weather";

test("expandNwsLayer splits multi-hour NWS values into hours", () => {
	const hours = expandNwsLayer([
		{ validTime: "2026-08-10T18:00:00+00:00/PT1H", value: 30 },
		{ validTime: "2026-08-10T19:00:00+00:00/PT3H", value: 32 },
		{ validTime: "2026-08-10T22:00:00+00:00/P1DT2H", value: 28 },
		{ validTime: "2026-08-12T00:00:00+00:00/PT1H", value: null },
	]);
	const at = (iso: string) => hours.get(Date.parse(iso));
	expect(at("2026-08-10T18:00:00Z")).toBe(30);
	expect(at("2026-08-10T21:00:00Z")).toBe(32);
	expect(at("2026-08-10T22:00:00Z")).toBe(28);
	expect(at("2026-08-11T23:00:00Z")).toBe(28);
	expect(at("2026-08-12T00:00:00Z")).toBeUndefined();
	expect(hours.size).toBe(1 + 3 + 26);
});

test("expandNwsLayer rejects malformed durations", () => {
	expect(() =>
		expandNwsLayer([{ validTime: "2026-08-10T18:00:00+00:00/1H", value: 1 }]),
	).toThrow();
});

test("solarFromSkyCover: clear noon is strong, overcast is cut, night is zero", () => {
	const houston = [29.76, -95.37] as const;
	const noon = new Date("2026-08-10T18:30:00Z"); // ~1:30 PM CDT
	const clear = solarFromSkyCover(noon, ...houston, 0);
	expect(clear).toBeGreaterThan(800);
	expect(solarFromSkyCover(noon, ...houston, 100)).toBeCloseTo(clear * 0.25, 5);
	expect(
		solarFromSkyCover(new Date("2026-08-10T08:00:00Z"), ...houston, 0),
	).toBe(0);
});
