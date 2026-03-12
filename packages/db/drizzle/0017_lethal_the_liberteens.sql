ALTER TABLE "placed_furniture" DROP CONSTRAINT "placed_furniture_scene_id_ar_scene_id_fk";
--> statement-breakpoint
ALTER TABLE "recoloured_image" DROP CONSTRAINT "recoloured_image_scene_id_ar_scene_id_fk";
--> statement-breakpoint
ALTER TABLE "screenshot" DROP CONSTRAINT "screenshot_scene_id_ar_scene_id_fk";
--> statement-breakpoint
ALTER TABLE "placed_furniture" ADD CONSTRAINT "placed_furniture_scene_id_ar_scene_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."ar_scene"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recoloured_image" ADD CONSTRAINT "recoloured_image_scene_id_ar_scene_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."ar_scene"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screenshot" ADD CONSTRAINT "screenshot_scene_id_ar_scene_id_fk" FOREIGN KEY ("scene_id") REFERENCES "public"."ar_scene"("id") ON DELETE cascade ON UPDATE no action;