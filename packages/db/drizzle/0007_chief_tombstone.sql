ALTER TABLE "furnituire_category" RENAME TO "furniture_category";--> statement-breakpoint
ALTER TABLE "furniture" DROP CONSTRAINT "furniture_furniture_category_id_furnituire_category_id_fk";
--> statement-breakpoint
ALTER TABLE "furniture" ADD CONSTRAINT "furniture_furniture_category_id_furniture_category_id_fk" FOREIGN KEY ("furniture_category_id") REFERENCES "public"."furniture_category"("id") ON DELETE no action ON UPDATE no action;