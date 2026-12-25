import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "./db";
import type { Ipo } from "./ipo-store";
import { posts, user } from "./schema";

export const APP_ID = "com.equidamai.bell";
export const PLAY = `https://play.google.com/store/apps/details?id=${APP_ID}`;

/** Opens the page in the app on Android, or Google Play when the app is missing. Other devices go to Google Play. */
export const appLink = (path: string, userAgent: string | null) => /Android/i.test(userAgent ?? "")
  ? `intent://equidamai.com${path}#Intent;scheme=https;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(PLAY)};end` : PLAY;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** What anyone with a post's link may see. Removed posts are not found. */
export async function sharedPost(db: Db, id: string) {
  if (!UUID.test(id)) return null;
  const [post] = await db.select({ id: posts.id, author: user.name, ipoId: posts.ipoId, body: posts.body, image: posts.image, createdAt: posts.createdAt, score: posts.score, commentCount: posts.commentCount })
    .from(posts).innerJoin(user, eq(user.id, posts.authorId)).where(and(eq(posts.id, id), isNull(posts.removedAt)));
  return post ?? null;
}

/** One line of at most `max` characters, cut at a word. */
export function excerpt(text: string, max: number) {
  const line = text.replace(/\s+/g, " ").trim(), all = [...line];
  if (all.length <= max) return line;
  const cut = all.slice(0, max - 1).join("");
  return `${cut.slice(0, cut.lastIndexOf(" ") > max / 2 ? cut.lastIndexOf(" ") : undefined)}…`;
}

/** The same picture as a wide JPG: WhatsApp skips previews over 600 KB. */
export const previewPicture = (url: string) => url.replace("/image/upload/", "/image/upload/c_fill,h_630,w_1200,q_auto/").replace(/\.webp$/, ".jpg");

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const date = (iso: unknown) => typeof iso === "string" && iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null;
/** The figures of an IPO, as label and value. Anything not announced is left out. */
export function ipoFacts(ipo: Ipo) {
  const detail = ipo.detail as { facts?: { label: string; value: string }[] } | null | undefined;
  const known = (label: string) => detail?.facts?.find((f) => f.label === label)?.value.replace(/\.00\b/g, "");
  const { price, lot, sizeCr } = ipo as { price?: number | null; lot?: number | null; sizeCr?: number | null };
  return [
    ["Price band", known("Price Band") ?? (price ? rupees(price) : null)],
    ["Lot size", lot ? `${lot.toLocaleString("en-IN")} shares` : null],
    ["Minimum investment", known("Min. Investment") ?? null],
    ["Issue size", sizeCr ? `${rupees(sizeCr)} Cr` : null],
    ["Opens", date(ipo.open)], ["Closes", date(ipo.close)], ["Allotment", date(ipo.allotment)], ["Listing", date(ipo.listing)],
  ].filter((f): f is [string, string] => !!f[1]);
}
