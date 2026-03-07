CREATE TABLE "paint_color" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brand" text DEFAULT 'Sherwin-Williams' NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"hex" text NOT NULL,
	"r" integer NOT NULL,
	"g" integer NOT NULL,
	"b" integer NOT NULL,
	CONSTRAINT "paint_color_code_unique" UNIQUE("code")
);
