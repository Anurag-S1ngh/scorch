import { ORPCError } from "@orpc/server";
import type { Database } from "@scorch/db";
import { practiceEvents, practices, teams } from "@scorch/db/schema/index";
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { minutesByZone } from "../planning";
import { ZONES } from "../uil";

const activity = z.enum(["football", "other", "band"]);
const eventType = z.enum([
	"reading",
	"zone_change",
	"break_start",
	"break_end",
	"cooling_zone_check",
	"note",
]);

async function myTeam(db: Database, userId: string) {
	const [team] = await db
		.select()
		.from(teams)
		.where(eq(teams.ownerId, userId))
		.limit(1);
	return team ?? null;
}

/** The practice if it belongs to this user's team; otherwise 404 (never reveal other teams' data). */
async function ownPractice(db: Database, userId: string, practiceId: string) {
	const [row] = await db
		.select({ practice: practices, team: teams })
		.from(practices)
		.innerJoin(teams, eq(practices.teamId, teams.id))
		.where(and(eq(practices.id, practiceId), eq(teams.ownerId, userId)))
		.limit(1);
	if (!row)
		throw new ORPCError("NOT_FOUND", { message: "Practice not found." });
	return row;
}

export const coachRouter = {
	team: {
		mine: protectedProcedure.handler(({ context }) =>
			myTeam(context.db, context.userId),
		),
		save: protectedProcedure
			.input(
				z.object({
					name: z.string().trim().min(1).max(80),
					// NWS forecasts cover the contiguous US; Scorch targets Texas
					latitude: z.number().min(24).max(50),
					longitude: z.number().min(-125).max(-66),
					uilClass: z.union([z.literal(2), z.literal(3)]),
					activity,
					usualStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
					// Texas spans Central time and (around El Paso) Mountain time
					timezone: z.enum(["America/Chicago", "America/Denver"]),
				}),
			)
			.handler(async ({ context, input }) => {
				const [team] = await context.db
					.insert(teams)
					.values({ ...input, ownerId: context.userId })
					.onConflictDoUpdate({ target: teams.ownerId, set: input })
					.returning();
				return team;
			}),
	},
	practice: {
		start: protectedProcedure
			.input(
				z.object({
					mode: z.enum(["live", "replay"]),
					startedAt: z.coerce.date(),
				}),
			)
			.handler(async ({ context, input }) => {
				const team = await myTeam(context.db, context.userId);
				if (!team)
					throw new ORPCError("PRECONDITION_FAILED", {
						message: "Set up your team first.",
					});
				const [practice] = await context.db
					.insert(practices)
					.values({
						teamId: team.id,
						mode: input.mode,
						startedAt: input.startedAt,
					})
					.returning();
				if (!practice) throw new ORPCError("INTERNAL_SERVER_ERROR");
				await context.db.insert(practiceEvents).values({
					practiceId: practice.id,
					type: "practice_start",
					at: input.startedAt,
				});
				return practice;
			}),
		log: protectedProcedure
			.input(
				z.object({
					practiceId: z.uuid(),
					events: z
						.array(
							z.object({
								type: eventType,
								at: z.coerce.date(),
								wbgtF: z.number().optional(),
								zoneWbgtF: z.number().optional(),
								zone: z.enum(ZONES as [string, ...string[]]).optional(),
								source: z.string().max(40).optional(),
								detail: z.record(z.string(), z.unknown()).optional(),
							}),
						)
						.min(1)
						.max(50),
				}),
			)
			.handler(async ({ context, input }) => {
				const { practice } = await ownPractice(
					context.db,
					context.userId,
					input.practiceId,
				);
				if (practice.endedAt)
					throw new ORPCError("CONFLICT", {
						message: "Practice already ended.",
					});
				await context.db
					.insert(practiceEvents)
					.values(input.events.map((e) => ({ ...e, practiceId: practice.id })));
				return { logged: input.events.length };
			}),
		end: protectedProcedure
			.input(z.object({ practiceId: z.uuid(), at: z.coerce.date() }))
			.handler(async ({ context, input }) => {
				const { practice } = await ownPractice(
					context.db,
					context.userId,
					input.practiceId,
				);
				if (practice.endedAt) return practice;
				const [ended] = await context.db
					.update(practices)
					.set({ endedAt: input.at })
					.where(eq(practices.id, practice.id))
					.returning();
				await context.db.insert(practiceEvents).values({
					practiceId: practice.id,
					type: "practice_end",
					at: input.at,
				});
				return ended;
			}),
		get: protectedProcedure
			.input(z.object({ practiceId: z.uuid() }))
			.handler(async ({ context, input }) => {
				const { practice, team } = await ownPractice(
					context.db,
					context.userId,
					input.practiceId,
				);
				const events = await context.db
					.select()
					.from(practiceEvents)
					.where(eq(practiceEvents.practiceId, practice.id))
					.orderBy(asc(practiceEvents.at));
				return { practice, team, events };
			}),
		/**
		 * Time in each zone over the 7 days up to the latest practice, and practice days in the
		 * 14 days before it (heat acclimatization). Same mode only, so replays never mix with live.
		 */
		heatLoad: protectedProcedure.handler(async ({ context }) => {
			const team = await myTeam(context.db, context.userId);
			if (!team) return null;
			const [latest] = await context.db
				.select()
				.from(practices)
				.where(eq(practices.teamId, team.id))
				.orderBy(desc(practices.startedAt))
				.limit(1);
			if (!latest) return null;
			const DAY = 86_400_000;
			const to = latest.startedAt.getTime();
			const recent = await context.db
				.select()
				.from(practices)
				.where(
					and(
						eq(practices.teamId, team.id),
						eq(practices.mode, latest.mode),
						gte(practices.startedAt, new Date(to - 14 * DAY)),
						lte(practices.startedAt, latest.startedAt),
					),
				);
			const week = recent.filter(
				(p) => p.startedAt.getTime() > to - 7 * DAY && p.endedAt,
			);
			const events = week.length
				? await context.db
						.select()
						.from(practiceEvents)
						.where(
							inArray(
								practiceEvents.practiceId,
								week.map((p) => p.id),
							),
						)
				: [];
			const minutes = { green: 0, yellow: 0, orange: 0, red: 0, black: 0 };
			for (const p of week) {
				const m = minutesByZone(
					events.filter((e) => e.practiceId === p.id),
					p.startedAt.getTime(),
					(p.endedAt as Date).getTime(),
				);
				for (const z of ZONES) minutes[z] += m[z];
			}
			const day = new Intl.DateTimeFormat("en-CA", { timeZone: team.timezone });
			return {
				mode: latest.mode,
				from: new Date(to - 7 * DAY),
				to: latest.startedAt,
				practices: week.length,
				minutes,
				practiceDays14: new Set(recent.map((p) => day.format(p.startedAt)))
					.size,
			};
		}),
		list: protectedProcedure.handler(async ({ context }) => {
			const team = await myTeam(context.db, context.userId);
			if (!team) return [];
			return context.db
				.select()
				.from(practices)
				.where(eq(practices.teamId, team.id))
				.orderBy(desc(practices.startedAt))
				.limit(30);
		}),
	},
};
