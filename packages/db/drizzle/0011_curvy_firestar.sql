ALTER TABLE "vb_keyword" ADD COLUMN "font_size" real NOT NULL DEFAULT 16;--> statement-breakpoint
ALTER TABLE "vb_keyword" DROP COLUMN "width";--> statement-breakpoint
ALTER TABLE "vb_keyword" DROP COLUMN "height";