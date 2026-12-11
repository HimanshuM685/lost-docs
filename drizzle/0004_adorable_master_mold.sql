ALTER TABLE "articles" ADD COLUMN "ai_review" jsonb;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "ai_reviewed_at" timestamp with time zone;--> statement-breakpoint
INSERT INTO "topics" ("slug", "name", "sort") VALUES
  ('security', 'Security', 4),
  ('backend', 'Backend', 5),
  ('frontend', 'Frontend', 6),
  ('systems', 'Systems', 7),
  ('data', 'Data', 8),
  ('tooling', 'Tooling', 9),
  ('stories', 'Stories', 10)
ON CONFLICT ("slug") DO NOTHING;
