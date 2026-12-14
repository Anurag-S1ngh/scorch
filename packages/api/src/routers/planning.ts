import { z } from "zod";

import { type Field, heatSeries } from "../conditions";
import { protectedProcedure } from "../index";
import { planDays, slotStats } from "../planning";
import { todayIn } from "../time";

const DAY = 86_400_000;

const field = z.object({
	latitude: z.number().min(24).max(50),
	longitude: z.number().min(-125).max(-66),
	uilClass: z.union([z.literal(2), z.literal(3)]),
	timezone: z.enum(["America/Chicago", "America/Denver"]),
});

const addDays = (date: string, n: number) =>
	new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY)
		.toISOString()
		.slice(0, 10);

// shortcut: per-isolate memo; 10 years of history barely changes, upgrade to KV if traffic grows
const preseasonCache = new Map<string, Awaited<ReturnType<typeof preseason>>>();

/** How each start time fared over the last 10 complete Augusts at this field. */
async function preseason(input: z.infer<typeof field>, now = new Date()) {
	const f: Field = input;
	const lastYear =
		now.getUTCMonth() > 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
	const years = Array.from({ length: 10 }, (_, i) => lastYear - 9 + i);
	const perYear = await Promise.all(
		years.map((y) =>
			// a day of slack on both ends so every August practice window has data
			heatSeries(
				f,
				new Date(`${y}-07-31T12:00:00Z`),
				new Date(`${y}-09-01T12:00:00Z`),
				now,
			),
		),
	);
	const hours = perYear.flatMap((s) => s.hours);
	const dates = years.flatMap((y) =>
		Array.from(
			{ length: 31 },
			(_, d) => `${y}-08-${String(d + 1).padStart(2, "0")}`,
		),
	);
	return {
		years: [years[0], years.at(-1)] as [number, number],
		slots: slotStats(hours, dates, input.timezone),
	};
}

export const planningRouter = {
	planning: {
		preseason: protectedProcedure.input(field).handler(async ({ input }) => {
			const key = `${input.latitude.toFixed(2)},${input.longitude.toFixed(2)},${input.uilClass},${input.timezone}`;
			const cached = preseasonCache.get(key);
			if (cached) return cached;
			const result = await preseason(input);
			preseasonCache.set(key, result);
			return result;
		}),
		/** The next 6 days from the NWS forecast: is the usual start hot, and is a cooler slot available? */
		week: protectedProcedure
			.input(
				field.extend({
					usualStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
				}),
			)
			.handler(async ({ input }) => {
				const now = new Date();
				const { hours } = await heatSeries(
					input,
					now,
					new Date(now.getTime() + 7 * DAY),
					now,
				);
				const today = todayIn(input.timezone, now);
				const dates = Array.from({ length: 6 }, (_, i) =>
					addDays(today, i + 1),
				);
				return planDays(
					hours,
					dates,
					input.timezone,
					input.usualStartTime,
				).filter((d) => d.usual !== null);
			}),
	},
};
