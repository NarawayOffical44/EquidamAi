ALTER TABLE "finno8"."comments" ADD COLUMN "score" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "finno8"."posts" ADD COLUMN "score" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "finno8"."posts" ADD COLUMN "comment_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE FUNCTION "finno8"."count_post_vote"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
	UPDATE "finno8"."posts" SET "score" = "score" + coalesce(NEW.value, 0) - coalesce(OLD.value, 0) WHERE "id" = coalesce(NEW.post_id, OLD.post_id);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "count_post_vote" AFTER INSERT OR UPDATE OR DELETE ON "finno8"."post_votes" FOR EACH ROW EXECUTE FUNCTION "finno8"."count_post_vote"();--> statement-breakpoint
CREATE FUNCTION "finno8"."count_comment_vote"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
	UPDATE "finno8"."comments" SET "score" = "score" + coalesce(NEW.value, 0) - coalesce(OLD.value, 0) WHERE "id" = coalesce(NEW.comment_id, OLD.comment_id);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "count_comment_vote" AFTER INSERT OR UPDATE OR DELETE ON "finno8"."comment_votes" FOR EACH ROW EXECUTE FUNCTION "finno8"."count_comment_vote"();--> statement-breakpoint
CREATE FUNCTION "finno8"."count_comment"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
	UPDATE "finno8"."posts" SET "comment_count" = "comment_count"
		+ (CASE WHEN NEW.id IS NOT NULL AND NEW.removed_at IS NULL THEN 1 ELSE 0 END) - (CASE WHEN OLD.id IS NOT NULL AND OLD.removed_at IS NULL THEN 1 ELSE 0 END)
	WHERE "id" = coalesce(NEW.post_id, OLD.post_id);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "count_comment" AFTER INSERT OR UPDATE OF "removed_at" OR DELETE ON "finno8"."comments" FOR EACH ROW EXECUTE FUNCTION "finno8"."count_comment"();--> statement-breakpoint
UPDATE "finno8"."posts" p SET
	"score" = (SELECT coalesce(sum(v.value), 0) FROM "finno8"."post_votes" v WHERE v.post_id = p.id),
	"comment_count" = (SELECT count(*) FROM "finno8"."comments" c WHERE c.post_id = p.id AND c.removed_at IS NULL);--> statement-breakpoint
UPDATE "finno8"."comments" c SET "score" = (SELECT coalesce(sum(v.value), 0) FROM "finno8"."comment_votes" v WHERE v.comment_id = c.id);
