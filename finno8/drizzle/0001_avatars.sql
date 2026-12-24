CREATE TABLE "finno8"."avatars" (
	"user_id" text PRIMARY KEY NOT NULL,
	"jpeg" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "finno8"."avatars" ADD CONSTRAINT "avatars_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "finno8"."user"("id") ON DELETE cascade ON UPDATE no action;