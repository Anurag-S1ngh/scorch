DROP INDEX "teams_ownerId_index";--> statement-breakpoint
CREATE UNIQUE INDEX "teams_ownerId_index" ON "teams" ("ownerId");