ALTER TABLE "profiles" ADD COLUMN "name_changed_at" timestamp with time zone;--> statement-breakpoint
-- Existing duplicate chosen names (case-insensitive): keep the oldest, send the others back to their Google name.
UPDATE "profiles" p SET "display_name" = NULL FROM (
  SELECT "user_id", row_number() OVER (PARTITION BY lower("display_name") ORDER BY "updated_at") AS rn FROM "profiles" WHERE "display_name" IS NOT NULL
) d WHERE p."user_id" = d."user_id" AND d.rn > 1;--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_display_name_lower_idx" ON "profiles" USING btree (lower("display_name"));