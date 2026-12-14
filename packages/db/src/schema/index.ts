import {
	doublePrecision,
	index,
	jsonb,
	pgEnum,
	pgTable,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";

export const activity = pgEnum("activity", ["football", "other", "band"]);
export const practiceMode = pgEnum("practice_mode", ["live", "replay"]);
export const eventType = pgEnum("practice_event_type", [
	"reading", // a WBGT check (before practice and every 30 min)
	"zone_change",
	"break_start",
	"break_end",
	"cooling_zone_check",
	"practice_start",
	"practice_end",
	"note",
]);

export const teams = pgTable(
	"teams",
	{
		id: uuid().primaryKey().defaultRandom(),
		/** Auth provider user id (MojoAuth). */
		ownerId: text().notNull(),
		name: text().notNull(),
		latitude: doublePrecision().notNull(),
		longitude: doublePrecision().notNull(),
		uilClass: smallint().notNull(), // 2 or 3
		activity: activity().notNull(),
		/** Usual local start time, "HH:MM". */
		usualStartTime: text().notNull(),
		timezone: text().notNull().default("America/Chicago"),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(t) => [uniqueIndex().on(t.ownerId)],
);

export const practices = pgTable(
	"practices",
	{
		id: uuid().primaryKey().defaultRandom(),
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: "cascade" }),
		mode: practiceMode().notNull().default("live"),
		/** Practice clock times. In replay mode these are the replayed (past) times. */
		startedAt: timestamp({ withTimezone: true }).notNull(),
		endedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(t) => [index().on(t.teamId, t.startedAt)],
);

export const practiceEvents = pgTable(
	"practice_events",
	{
		id: uuid().primaryKey().defaultRandom(),
		practiceId: uuid()
			.notNull()
			.references(() => practices.id, { onDelete: "cascade" }),
		type: eventType().notNull(),
		/** Practice clock time of the event. */
		at: timestamp({ withTimezone: true }).notNull(),
		/** For readings and zone changes. */
		wbgtF: doublePrecision(),
		zoneWbgtF: doublePrecision(),
		zone: text(),
		source: text(),
		detail: jsonb(),
	},
	(t) => [index().on(t.practiceId, t.at)],
);

/** Browser Web Push subscriptions for pre-practice alerts (one per device). */
export const pushSubscriptions = pgTable("push_subscriptions", {
	id: uuid().primaryKey().defaultRandom(),
	teamId: uuid()
		.notNull()
		.references(() => teams.id, { onDelete: "cascade" }),
	endpoint: text().notNull().unique(),
	p256dh: text().notNull(),
	auth: text().notNull(),
	/** Local date ("YYYY-MM-DD") of the last pre-practice alert, so each day sends at most once. */
	lastAlertDate: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
