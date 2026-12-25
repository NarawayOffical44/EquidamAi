import { relations } from "drizzle-orm";
import { type AnyPgColumn, boolean, index, integer, jsonb, pgSchema, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Own Postgres schema: keeps these tables apart from Evaldam's and out of Supabase's public API. */
export const finno8 = pgSchema("finno8");

const time = (name: string) => timestamp(name, { withTimezone: true, precision: 3 });
const created = () => time("created_at").notNull().defaultNow();
const updated = () => time("updated_at").notNull().defaultNow();

// Login tables. Column set is defined by Better Auth.
export const user = finno8.table("user", {
  id: text("id").primaryKey(), name: text("name").notNull(), email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false), image: text("image"), createdAt: created(), updatedAt: updated(),
});
const userId = (name = "user_id") => text(name).notNull().references(() => user.id, { onDelete: "cascade" });
export const session = finno8.table("session", {
  id: text("id").primaryKey(), expiresAt: time("expires_at").notNull(), token: text("token").notNull().unique(), createdAt: created(), updatedAt: updated(),
  ipAddress: text("ip_address"), userAgent: text("user_agent"), userId: userId(),
}, (t) => [index().on(t.userId)]);
export const account = finno8.table("account", {
  id: text("id").primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(), userId: userId(),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: time("access_token_expires_at"), refreshTokenExpiresAt: time("refresh_token_expires_at"),
  scope: text("scope"), password: text("password"), createdAt: created(), updatedAt: updated(),
}, (t) => [index().on(t.userId)]);
export const verification = finno8.table("verification", {
  id: text("id").primaryKey(), identifier: text("identifier").notNull(), value: text("value").notNull(), expiresAt: time("expires_at").notNull(),
  createdAt: created(), updatedAt: updated(),
}, (t) => [index().on(t.identifier)]);

// Lets a sign-in and its user be read in one query.
export const userRelations = relations(user, ({ many }) => ({ sessions: many(session), accounts: many(account) }));
export const sessionRelations = relations(session, ({ one }) => ({ user: one(user, { fields: [session.userId], references: [user.id] }) }));
export const accountRelations = relations(account, ({ one }) => ({ user: one(user, { fields: [account.userId], references: [user.id] }) }));

/** Profile photos, already cropped small by the app. Base64 WebP; the column kept its first name. */
export const avatars = finno8.table("avatars", { userId: userId().primaryKey(), webp: text("jpeg").notNull() });

// The totals (score, comment_count) sit on the row itself, so reading a feed never counts votes. Database triggers keep them right.
// Ids of posts and comments are made on the phone, so a retried upload cannot create a duplicate.
export const posts = finno8.table("posts", {
  id: uuid("id").primaryKey(), authorId: userId("author_id"), ipoId: text("ipo_id"),
  topic: text("topic").notNull(), body: text("body").notNull(), image: text("image"), createdAt: created(), removedAt: time("removed_at"),
  score: integer("score").notNull().default(0), commentCount: integer("comment_count").notNull().default(0),
}, (t) => [index().on(t.createdAt, t.id), index().on(t.ipoId, t.createdAt), index().on(t.authorId)]);
export const comments = finno8.table("comments", {
  id: uuid("id").primaryKey(), postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, { onDelete: "set null" }),
  authorId: userId("author_id"), body: text("body").notNull(), createdAt: created(), removedAt: time("removed_at"),
  score: integer("score").notNull().default(0),
}, (t) => [index().on(t.postId), index().on(t.authorId), index().on(t.parentId)]);

export const postVotes = finno8.table("post_votes", {
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }), userId: userId(), value: smallint("value").notNull(),
}, (t) => [primaryKey({ columns: [t.postId, t.userId] }), index().on(t.userId)]);
export const commentVotes = finno8.table("comment_votes", {
  commentId: uuid("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }), userId: userId(), value: smallint("value").notNull(),
}, (t) => [primaryKey({ columns: [t.commentId, t.userId] }), index().on(t.userId)]);

export const blocks = finno8.table("blocks", { userId: userId(), blockedId: userId("blocked_id"), createdAt: created() },
  (t) => [primaryKey({ columns: [t.userId, t.blockedId] })]);
export const reports = finno8.table("reports", {
  targetType: text("target_type").$type<"post" | "comment">().notNull(), targetId: uuid("target_id").notNull(), reporterId: userId("reporter_id"),
  reason: text("reason").notNull(), createdAt: created(), resolvedAt: time("resolved_at"),
}, (t) => [primaryKey({ columns: [t.targetType, t.targetId, t.reporterId] })]);

/** One row per IPO, kept as collected. The logo is a small picture, base64. */
export const ipos = finno8.table("ipos", {
  id: text("id").primaryKey(), data: jsonb("data").$type<{ [key: string]: unknown }>().notNull(),
  logo: text("logo"), updatedAt: updated(),
});
/** When a scheduled job last started and last finished, so it runs once however often the server restarts. */
/** Phones that get a notification when someone comments on the person's post or replies to them. A phone belongs to whoever signed in on it last. */
export const pushTokens = finno8.table("push_tokens", { token: text("token").primaryKey(), userId: userId(), updatedAt: updated() }, (t) => [index().on(t.userId)]);
export const jobs = finno8.table("jobs", { name: text("name").primaryKey(), startedAt: time("started_at").notNull(), doneAt: time("done_at") });
