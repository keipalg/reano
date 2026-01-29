CREATE TABLE "user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "user_user_id_unique" UNIQUE("user_id")
);
