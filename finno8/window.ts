import { and, eq, inArray, isNotNull, or } from "drizzle-orm";
import type { Db } from "./db";
import type { Images } from "./images";
import type { IpoStore } from "./ipo-store";
import { comments, posts, reports } from "./schema";

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** IPOs are kept for one year after listing, or after closing or opening when there is no listing date. Without any date an IPO is kept. */
export function isExpired(ipo: { [key: string]: unknown }, now: Date) {
  const last = [ipo.listing, ipo.close, ipo.open].find(isDay);
  const limit = new Date(now);
  limit.setUTCFullYear(limit.getUTCFullYear() - 1);
  return last !== undefined && last < limit.toISOString().slice(0, 10);
}

/**
 * Deletes every expired IPO for good, with its whole community: posts, comments, votes, reports and photos.
 * The IPO itself goes last, so a run that fails halfway is finished by the next one. Returns the deleted ids.
 */
export async function removeExpired({ ipos, db, images, now = new Date() }: { ipos: IpoStore; db: Db; images?: Images; now?: Date }) {
  const old = ipos.all().ipos.filter((i) => isExpired(i, now)).map((i) => i.id);
  for (const id of old) {
    const inGroup = db.select({ id: posts.id }).from(posts).where(eq(posts.ipoId, id));
    const withPhoto = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.ipoId, id), isNotNull(posts.image)));
    if (withPhoto.length && !images) throw new Error("Photos cannot be deleted without Cloudinary");
    for (const p of withPhoto) await images?.remove(p.id);
    await db.transaction(async (tx) => {
      await tx.delete(reports).where(or(
        and(eq(reports.targetType, "post"), inArray(reports.targetId, inGroup)),
        and(eq(reports.targetType, "comment"), inArray(reports.targetId, db.select({ id: comments.id }).from(comments).where(inArray(comments.postId, inGroup)))),
      ));
      // Comments and votes are deleted with their post by the database.
      await tx.delete(posts).where(eq(posts.ipoId, id));
    });
    await ipos.remove(id);
  }
  return old;
}
