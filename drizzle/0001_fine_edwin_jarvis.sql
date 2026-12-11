ALTER TABLE "articles" ADD COLUMN "hero_bytes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "hero_hash" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "hero_w" integer;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "hero_h" integer;