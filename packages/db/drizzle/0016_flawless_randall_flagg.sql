CREATE TABLE "recoloured_image_favorite" (
	"user_id" uuid NOT NULL,
	"recoloured_image_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "recoloured_image_favorite_user_id_recoloured_image_id_pk" PRIMARY KEY("user_id","recoloured_image_id")
);
--> statement-breakpoint
CREATE TABLE "screenshot_favorite" (
	"user_id" uuid NOT NULL,
	"screenshot_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "screenshot_favorite_user_id_screenshot_id_pk" PRIMARY KEY("user_id","screenshot_id")
);
--> statement-breakpoint
ALTER TABLE "recoloured_image_favorite" ADD CONSTRAINT "recoloured_image_favorite_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recoloured_image_favorite" ADD CONSTRAINT "recoloured_image_favorite_recoloured_image_id_recoloured_image_id_fk" FOREIGN KEY ("recoloured_image_id") REFERENCES "public"."recoloured_image"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screenshot_favorite" ADD CONSTRAINT "screenshot_favorite_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "screenshot_favorite" ADD CONSTRAINT "screenshot_favorite_screenshot_id_screenshot_id_fk" FOREIGN KEY ("screenshot_id") REFERENCES "public"."screenshot"("id") ON DELETE cascade ON UPDATE no action;