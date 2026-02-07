CREATE TABLE "vb_color" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vision_board_id" uuid NOT NULL,
	"dominant" boolean DEFAULT false NOT NULL,
	"hex_code" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vb_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vision_board_id" uuid NOT NULL,
	"img_path" text NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"width" real NOT NULL,
	"height" real NOT NULL,
	"rotation" real NOT NULL,
	"z_index" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vb_keyword" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vision_board_id" uuid NOT NULL,
	"keyword" text NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"width" real NOT NULL,
	"height" real NOT NULL,
	"rotation" real NOT NULL,
	"z_index" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vb_room_type" (
	"vision_board_id" uuid NOT NULL,
	"room_type_id" uuid NOT NULL,
	CONSTRAINT "vb_room_type_vision_board_id_room_type_id_pk" PRIMARY KEY("vision_board_id","room_type_id")
);
--> statement-breakpoint
CREATE TABLE "vb_style" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vision_board" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vb_style_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"font" text NOT NULL,
	"screenshot_path" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vb_color" ADD CONSTRAINT "vb_color_vision_board_id_vision_board_id_fk" FOREIGN KEY ("vision_board_id") REFERENCES "public"."vision_board"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vb_image" ADD CONSTRAINT "vb_image_vision_board_id_vision_board_id_fk" FOREIGN KEY ("vision_board_id") REFERENCES "public"."vision_board"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vb_keyword" ADD CONSTRAINT "vb_keyword_vision_board_id_vision_board_id_fk" FOREIGN KEY ("vision_board_id") REFERENCES "public"."vision_board"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vb_room_type" ADD CONSTRAINT "vb_room_type_vision_board_id_vision_board_id_fk" FOREIGN KEY ("vision_board_id") REFERENCES "public"."vision_board"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vb_room_type" ADD CONSTRAINT "vb_room_type_room_type_id_room_type_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vision_board" ADD CONSTRAINT "vision_board_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vision_board" ADD CONSTRAINT "vision_board_vb_style_id_vb_style_id_fk" FOREIGN KEY ("vb_style_id") REFERENCES "public"."vb_style"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation" ADD CONSTRAINT "recommendation_vision_board_id_vision_board_id_fk" FOREIGN KEY ("vision_board_id") REFERENCES "public"."vision_board"("id") ON DELETE cascade ON UPDATE no action;