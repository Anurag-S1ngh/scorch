import { ORPCError, type RouterClient } from "@orpc/server";
import { z } from "zod";

import { getZone, heatSeries } from "../conditions";
import { protectedProcedure, publicProcedure } from "../index";
import { alertsRouter } from "./alerts";
import { coachRouter } from "./coach";
import { planningRouter } from "./planning";

const field = {
	// NWS forecasts cover the contiguous US; Scorch targets Texas
	latitude: z.number().min(24).max(50),
	longitude: z.number().min(-125).max(-66),
	uilClass: z.union([z.literal(2), z.literal(3)]),
};

export const appRouter = {
	healthCheck: publicProcedure.handler(() => {
		return "OK";
	}),
	/** The signed-in WorkOS user id, as verified by the API. */
	me: protectedProcedure.handler(({ context }) => ({ userId: context.userId })),
	...coachRouter,
	...planningRouter,
	...alertsRouter,
	heat: {
		at: publicProcedure
			.input(
				z.object({
					...field,
					activity: z.enum(["football", "other", "band"]),
					time: z.coerce.date(),
				}),
			)
			.handler(async ({ input }) => {
				const result = await getZone(input, input.activity, input.time);
				if (!result)
					throw new ORPCError("NOT_FOUND", {
						message: "No weather data for that time and place.",
					});
				return result;
			}),
		series: publicProcedure
			.input(
				z
					.object({ ...field, start: z.coerce.date(), end: z.coerce.date() })
					.refine((i) => i.end >= i.start, "end must not be before start")
					.refine(
						(i) => i.end.getTime() - i.start.getTime() <= 31 * 86_400_000,
						"range is limited to 31 days",
					),
			)
			.handler(({ input }) => heatSeries(input, input.start, input.end)),
	},
};
export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
