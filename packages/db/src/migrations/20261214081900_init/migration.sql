CREATE TYPE "activity" AS ENUM('football', 'other', 'band');--> statement-breakpoint
CREATE TYPE "practice_event_type" AS ENUM('reading', 'zone_change', 'break_start', 'break_end', 'cooling_zone_check', 'practice_start', 'practice_end', 'note');--> statement-breakpoint
CREATE TYPE "practice_mode" AS ENUM('live', 'replay');--> statement-breakpoint
CREATE TABLE "practice_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"practiceId" uuid NOT NULL,
	"type" "practice_event_type" NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"wbgtF" double precision,
	"zoneWbgtF" double precision,
	"zone" text,
	"source" text,
	"detail" jsonb
);
--> statement-breakpoint
CREATE TABLE "practices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"teamId" uuid NOT NULL,
	"mode" "practice_mode" DEFAULT 'live'::"practice_mode" NOT NULL,
	"startedAt" timestamp with time zone NOT NULL,
	"endedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"ownerId" text NOT NULL,
	"name" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"uilClass" smallint NOT NULL,
	"activity" "activity" NOT NULL,
	"usualStartTime" text NOT NULL,
	"timezone" text DEFAULT 'America/Chicago' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "practice_events_practiceId_at_index" ON "practice_events" ("practiceId","at");--> statement-breakpoint
CREATE INDEX "practices_teamId_startedAt_index" ON "practices" ("teamId","startedAt");--> statement-breakpoint
CREATE INDEX "teams_ownerId_index" ON "teams" ("ownerId");--> statement-breakpoint
ALTER TABLE "practice_events" ADD CONSTRAINT "practice_events_practiceId_practices_id_fkey" FOREIGN KEY ("practiceId") REFERENCES "practices"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practices" ADD CONSTRAINT "practices_teamId_teams_id_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE;