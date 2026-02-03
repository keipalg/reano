CREATE TABLE "recoloured_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"scene_id" uuid,
	"path" text NOT NULL,
	"area" text,
	"hex_code" text,
	"rgb_value" text,
	"pantone_code" text,
	"pantone_name" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shopping_list_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"sku_id" uuid NOT NULL,
	"scene_id" uuid NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL,
	"purchased_at" timestamp,
	"fb_price" real
);
--> statement-breakpoint
ALTER TABLE "recoloured_image" ADD CONSTRAINT "recoloured_image_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_list_item" ADD CONSTRAINT "shopping_list_item_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;