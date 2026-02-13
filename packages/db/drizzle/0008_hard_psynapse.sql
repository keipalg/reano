ALTER TABLE "vb_style" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "vb_style" CASCADE;--> statement-breakpoint
ALTER TABLE "vision_board" DROP CONSTRAINT "vision_board_vb_style_id_vb_style_id_fk";
--> statement-breakpoint
ALTER TABLE "vision_board" DROP COLUMN "vb_style_id";