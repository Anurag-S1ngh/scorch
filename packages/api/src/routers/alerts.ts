import { ORPCError } from "@orpc/server";
import { pushSubscriptions, teams } from "@scorch/db/schema/index";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { alertFor, sendPush } from "../alerts";
import { protectedProcedure, publicProcedure } from "../index";

const subscription = z.object({
	endpoint: z.url().startsWith("https://"),
	keys: z.object({
		p256dh: z.string().min(1).max(200),
		auth: z.string().min(1).max(100),
	}),
});

export const alertsRouter = {
	alerts: {
		publicKey: publicProcedure.handler(
			({ context }) => context.vapid?.publicKey ?? null,
		),
		subscribe: protectedProcedure
			.input(subscription)
			.handler(async ({ context, input }) => {
				const [team] = await context.db
					.select()
					.from(teams)
					.where(eq(teams.ownerId, context.userId))
					.limit(1);
				if (!team)
					throw new ORPCError("PRECONDITION_FAILED", {
						message: "Set up your team first.",
					});
				const values = {
					teamId: team.id,
					endpoint: input.endpoint,
					p256dh: input.keys.p256dh,
					auth: input.keys.auth,
				};
				await context.db
					.insert(pushSubscriptions)
					.values(values)
					.onConflictDoUpdate({
						target: pushSubscriptions.endpoint,
						set: values,
					});
				return { ok: true };
			}),
		unsubscribe: protectedProcedure
			.input(z.object({ endpoint: z.url() }))
			.handler(async ({ context, input }) => {
				const [team] = await context.db
					.select()
					.from(teams)
					.where(eq(teams.ownerId, context.userId))
					.limit(1);
				if (team)
					await context.db
						.delete(pushSubscriptions)
						.where(
							and(
								eq(pushSubscriptions.endpoint, input.endpoint),
								eq(pushSubscriptions.teamId, team.id),
							),
						);
				return { ok: true };
			}),
		/** Sends the alert a practice starting now would get, to this coach's devices. */
		test: protectedProcedure.handler(async ({ context }) => {
			if (!context.vapid)
				throw new ORPCError("PRECONDITION_FAILED", {
					message: "Alerts aren't configured on the server.",
				});
			const rows = await context.db
				.select({ sub: pushSubscriptions, team: teams })
				.from(pushSubscriptions)
				.innerJoin(teams, eq(pushSubscriptions.teamId, teams.id))
				.where(eq(teams.ownerId, context.userId));
			const first = rows[0];
			if (!first)
				throw new ORPCError("PRECONDITION_FAILED", {
					message: "Turn on alerts on this device first.",
				});
			const payload = await alertFor(
				first.team,
				new Date(),
				"Test alert · practice now",
			);
			if (!payload)
				throw new ORPCError("NOT_FOUND", {
					message: "No forecast for your field right now.",
				});
			let sent = 0;
			for (const { sub } of rows)
				if (await sendPush(context.vapid, sub, payload)) sent++;
			return { sent };
		}),
	},
};
