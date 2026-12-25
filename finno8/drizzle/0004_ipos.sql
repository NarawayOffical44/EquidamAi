CREATE TABLE "finno8"."ipos" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"logo" text,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "finno8"."jobs" (
	"name" text PRIMARY KEY NOT NULL,
	"started_at" timestamp (3) with time zone NOT NULL,
	"done_at" timestamp (3) with time zone
);
