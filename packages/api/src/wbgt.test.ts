import { describe, expect, test } from "bun:test";
import { createLWBGT } from "lwbgt";

import { calculateWbgt, type WbgtInput } from "./wbgt";

// Oracle: lwbgt's v1 kernel reproduces the original Argonne C bit for bit (float32).
const oracle = await createLWBGT();

function oracleWbgt(i: WbgtInput) {
	const r = oracle.calculate(
		{
			year: i.time.getUTCFullYear(),
			month: i.time.getUTCMonth() + 1,
			day: i.time.getUTCDate(),
			hour: i.time.getUTCHours(),
			minute: i.time.getUTCMinutes(),
			gmt_offset_hours: 0,
			averaging_minutes: i.averagingMinutes,
			urban: i.urban ? 1 : 0,
			latitude_deg_north: i.latitude,
			longitude_deg_east: i.longitude,
			solar_w_m2: i.solar,
			pressure_hpa: i.pressure,
			air_temperature_c: i.airTemperature,
			relative_humidity_percent: i.relativeHumidity,
			wind_speed_m_s: i.windSpeed,
			wind_height_m: i.windHeight,
			vertical_temperature_difference_c: i.verticalTemperatureDifference,
		},
		{ kernel: "v1", psychrometric: false },
	);
	return r.status === 0 ? r.wbgt_c : null;
}

// Deterministic PRNG (mulberry32) so failures are reproducible.
function rng(initialSeed: number) {
	let seed = initialSeed;
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

describe("calculateWbgt matches the Liljegren reference", () => {
	test("Texas summer afternoon, known-hot conditions", () => {
		const input: WbgtInput = {
			time: new Date("2026-08-10T21:00:00Z"), // 4 PM CDT, Houston
			averagingMinutes: 60,
			latitude: 29.76,
			longitude: -95.37,
			solar: 750,
			pressure: 1012,
			airTemperature: 35,
			relativeHumidity: 50,
			windSpeed: 3,
			windHeight: 10,
			verticalTemperatureDifference: 0,
			urban: true,
		};
		const ours = calculateWbgt(input);
		expect(ours).not.toBeNull();
		expect(ours?.wbgt).toBeCloseTo(oracleWbgt(input) as number, 1);
		// sanity: this is a dangerous afternoon (UIL Class 2 orange/red, ~31-32 °C)
		expect(ours?.wbgt).toBeGreaterThan(29);
	});

	test("5,000 random inputs agree within 0.1 °C", () => {
		const r = rng(42);
		const between = (lo: number, hi: number) => lo + r() * (hi - lo);
		let maxDiff = 0;
		let compared = 0;
		for (let n = 0; n < 5000; n++) {
			const input: WbgtInput = {
				time: new Date(
					Date.UTC(
						2000 + Math.floor(r() * 49),
						Math.floor(r() * 12),
						1 + Math.floor(r() * 28),
						Math.floor(r() * 24),
					),
				),
				averagingMinutes: 60,
				latitude: between(25, 37),
				longitude: between(-107, -93),
				solar: between(0, 1100),
				pressure: between(880, 1030),
				airTemperature: between(10, 45),
				relativeHumidity: between(5, 100),
				windSpeed: between(0, 12),
				windHeight: r() < 0.5 ? 10 : 2,
				verticalTemperatureDifference: between(-2, 2),
				urban: r() < 0.5,
			};
			const ours = calculateWbgt(input)?.wbgt ?? null;
			const ref = oracleWbgt(input);
			// float32 vs float64 can flip convergence only at the edge; both must agree on failure
			expect(ours === null).toBe(ref === null);
			if (ours !== null && ref !== null) {
				maxDiff = Math.max(maxDiff, Math.abs(ours - ref));
				compared++;
			}
		}
		console.log(`compared ${compared}, max |diff| = ${maxDiff.toFixed(4)} °C`);
		expect(maxDiff).toBeLessThan(0.1);
	});
});
