import { createHash, timingSafeEqual } from "node:crypto";
import { join } from "node:path";
import { existsSync } from "node:fs";
import rateLimit from "@fastify/rate-limit";
import { and, count, desc, eq, gt, inArray, isNotNull, isNull, notInArray, sql } from "drizzle-orm";
import Fastify, { type FastifyRequest } from "fastify";
import { validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Auth } from "./auth";
import type { Db } from "./db";
import type { Images } from "./images";
import { IpoList, type IpoStore } from "./ipo-store";
import { avatars, blocks, comments, commentVotes, posts, postVotes, reports, user } from "./schema";

const logoDir = join(process.cwd(), "public/finno8/logos");
const Id = z.object({ id: z.uuid() });
/** The app converts every picture to a small WebP before uploading; anything else is refused. `kb` is the largest file taken. */
const Picture = (kb: number) => z.base64().max(Math.ceil((kb * 1024) / 3) * 4).refine((s) => {
  const head = Buffer.from(s.slice(0, 16), "base64").toString("latin1");
  return head.startsWith("RIFF") && head.slice(8) === "WEBP";
}, "Use a WebP picture");
/** Keeps one account from using up the free image space. */
const PICTURES_A_DAY = 20;
const Body = z.string().trim().min(1).max(5000);
const Vote = z.object({ value: z.union([z.literal(-1), z.literal(0), z.literal(1)]) });
const Report = z.object({ reason: z.string().trim().min(1).max(500) });
const Target = z.object({ type: z.enum(["post", "comment"]), id: z.uuid() });
const fail = (statusCode: number, message: string) => Object.assign(new Error(message), { statusCode });
const digest = (s: string) => createHash("sha256").update(s).digest();

export async function buildApp({ ipos, community, adminKey, sealKey, logger = false }: { ipos: IpoStore; community?: { db: Db; auth: Auth; images?: Images }; adminKey?: string; sealKey?: string; logger?: boolean }) {
  const app = Fastify({ logger, bodyLimit: 256 * 1024 }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  // Mobile networks put many people behind one address, so the limits are generous.
  await app.register(rateLimit, { max: 600, timeWindow: "1 minute" });

  app.setErrorHandler((error: Error & { statusCode?: number }, req, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) req.log.error(error);
    return reply.status(status).send({ error: status >= 500 && status !== 503 ? "Something went wrong" : error.message });
  });
  const admin = async (req: FastifyRequest) => {
    const given = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
    if (!adminKey || !timingSafeEqual(digest(given), digest(adminKey))) throw fail(401, "Not allowed");
  };
  app.get("/health", async () => { if (community) await community.db.execute(sql`select 1`); return { ok: true, community: !!community, images: !!community?.images }; });

  // Public half of the key used by `npm run finno8:seal`.
  app.get("/seal-key", async () => { if (!sealKey) throw fail(404, "No key"); return { key: sealKey }; });

  // Owner only, using the admin key: add or update IPOs, and delete one.
  app.put("/v1/admin/ipos", { onRequest: admin, bodyLimit: 10 * 1024 * 1024, schema: { body: z.object({ ipos: IpoList }) } }, async (req) => ({ saved: await ipos.save(req.body.ipos) }));
  app.delete("/v1/admin/ipos/:id", { onRequest: admin, schema: { params: z.object({ id: z.string().max(120) }) } }, async (req, reply) => {
    if (!ipos.has(req.params.id)) throw fail(404, "IPO not found");
    await ipos.remove(req.params.id);
    return reply.status(204).send();
  });

  if (!community) {
    app.all("/*", async () => { throw fail(503, "The community is not available yet"); });
    return app;
  }
  const { db, auth, images } = community;

  const headersOf = (req: FastifyRequest) => {
    const h = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) h.set(k, String(v));
    h.delete("cookie");
    h.set("x-forwarded-for", req.ip);
    return h;
  };
  // The sign-in is looked up once per request, however many times it is needed.
  const viewers = new WeakMap<FastifyRequest, Promise<string | null>>();
  const viewer = (req: FastifyRequest) => {
    const known = viewers.get(req) ?? auth.api.getSession({ headers: headersOf(req) }).then((s) => s?.user.id ?? null);
    viewers.set(req, known);
    return known;
  };
  const member = async (req: FastifyRequest) => { const id = await viewer(req); if (!id) throw fail(401, "Please sign in"); return id; };
  const writes = { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } };

  // Everything under /v1 is for signed-in people; the owner's /v1/admin routes check their own key.
  app.addHook("onRequest", async (req) => { if (req.url.startsWith("/v1/") && !req.url.startsWith("/v1/admin/")) await member(req); });

  // Built once per change to the data. A phone that already has this version gets an empty 304.
  let built: { from: unknown; body: string; etag: string } | undefined;
  app.get("/v1/ipos", async (req, reply) => {
    const data = ipos.all();
    if (built?.from !== data) {
      const body = JSON.stringify({ generatedAt: data.generatedAt, ipos: data.ipos.map((i) => ({ ...i, logo: existsSync(join(logoDir, `${i.id}.png`)) ? `/finno8/logos/${i.id}.png` : null })) });
      built = { from: data, body, etag: digest(body).toString("hex").slice(0, 32) };
    }
    reply.header("cache-control", "private, no-cache").header("etag", `"${built.etag}"`);
    // Proxies may mark the tag as weak after compressing the reply.
    if (req.headers["if-none-match"]?.includes(built.etag)) return reply.status(304).send();
    return reply.type("application/json; charset=utf-8").send(built.body);
  });
  // Sign up, sign in, sign out, delete account: handled by Better Auth.
  app.route({ method: ["GET", "POST"], url: "/auth/*", handler: async (req, reply) => {
    const headers = headersOf(req);
    headers.delete("content-length");
    // Photos are set only by /v1/me/avatar, so nobody can point their picture at another website.
    const { image: _image, ...sent } = (req.body ?? {}) as Record<string, unknown>;
    const res = await auth.handler(new Request(new URL(req.url, auth.options.baseURL), {
      method: req.method, headers, ...(req.method === "POST" && { body: JSON.stringify(sent) }),
    }));
    reply.status(res.status);
    // The app signs in with a token, so no cookies are set on the shared equidamai.com domain.
    res.headers.forEach((v, k) => { if (k !== "set-cookie") reply.header(k, v); });
    return reply.send(await res.text());
  } });

  const blockedBy = (me: string | null) => db.select({ id: blocks.blockedId }).from(blocks).where(eq(blocks.userId, me ?? ""));
  const postFields = (me: string | null) => ({
    id: posts.id, author: { id: user.id, name: user.name, image: user.image }, ipoId: posts.ipoId, topic: posts.topic, body: posts.body, image: posts.image, createdAt: posts.createdAt,
    score: posts.score,
    myVote: sql<number>`coalesce((select v.value from finno8.post_votes v where v.post_id = ${posts.id} and v.user_id = ${me ?? ""}), 0)::int`,
    commentCount: posts.commentCount,
  });
  const visiblePost = (me: string | null) => and(isNull(posts.removedAt), notInArray(posts.authorId, blockedBy(me)));
  const needPost = async (id: string) => {
    const [p] = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, id), isNull(posts.removedAt)));
    if (!p) throw fail(404, "Post not found");
  };
  const needComment = async (id: string) => {
    const [c] = await db.select({ id: comments.id }).from(comments).where(and(eq(comments.id, id), isNull(comments.removedAt)));
    if (!c) throw fail(404, "Comment not found");
  };

  /** `view` picks the open feed, or the reader's own posts everywhere. Newest first. Pass the returned `next` back as `before` for the following page. */
  app.get("/v1/posts", { schema: { querystring: z.object({
    ipoId: z.string().max(120).optional(), view: z.enum(["all", "feed", "mine"]).default("all"), limit: z.coerce.number().int().min(1).max(50).default(20),
    before: z.string().regex(/^\d{1,15}_[0-9a-f-]{36}$/).optional(),
  }) } }, async (req) => {
    const { ipoId, view, limit, before } = req.query;
    const me = await viewer(req);
    const [ms, id] = before?.split("_") ?? [];
    const rows = await db.select(postFields(me)).from(posts).innerJoin(user, eq(user.id, posts.authorId))
      .where(and(visiblePost(me), ipoId ? eq(posts.ipoId, ipoId) : undefined,
        view === "feed" ? isNull(posts.ipoId) : view === "mine" ? eq(posts.authorId, me ?? "") : undefined,
        ms && id ? sql`(${posts.createdAt}, ${posts.id}) < (${new Date(Number(ms)).toISOString()}::timestamptz, ${id}::uuid)` : undefined))
      .orderBy(desc(posts.createdAt), desc(posts.id)).limit(limit + 1);
    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return { posts: page, next: rows.length > limit && last ? `${last.createdAt.getTime()}_${last.id}` : null };
  });

  app.get("/v1/posts/:id", { schema: { params: Id } }, async (req) => {
    const me = await viewer(req);
    const [post] = await db.select(postFields(me)).from(posts).innerJoin(user, eq(user.id, posts.authorId)).where(and(eq(posts.id, req.params.id), visiblePost(me)));
    if (!post) throw fail(404, "Post not found");
    const hidden = new Set((await blockedBy(me)).map((b) => b.id));
    const rows = await db.select({
      id: comments.id, parentId: comments.parentId, author: { id: user.id, name: user.name, image: user.image }, body: comments.body, createdAt: comments.createdAt, removedAt: comments.removedAt,
      score: comments.score,
      myVote: sql<number>`coalesce((select v.value from finno8.comment_votes v where v.comment_id = ${comments.id} and v.user_id = ${me ?? ""}), 0)::int`,
    }).from(comments).innerJoin(user, eq(user.id, comments.authorId)).where(eq(comments.postId, post.id)).orderBy(comments.createdAt);
    // Removed and blocked comments keep their place, without author or text, so replies still line up.
    return { ...post, comments: rows.map(({ removedAt, ...c }) => removedAt || hidden.has(c.author.id) ? { ...c, author: null, body: null } : c) };
  });

  const removePicture = async (id: string) => {
    if (!images) throw fail(503, "Pictures are not available right now");
    await images.remove(id);
  };

  app.post("/v1/posts", { ...writes, schema: { body: z.object({
    id: z.uuid(), body: Body, ipoId: z.string().max(120).nullish(), topic: z.enum(["DISCUSSION", "QUESTION", "BULL", "BEAR"]).default("DISCUSSION"),
    picture: Picture(160).optional(),
  }) } }, async (req, reply) => {
    const me = await member(req);
    const { id, body, topic, ipoId = null, picture } = req.body;
    if (ipoId && !ipos.has(ipoId)) throw fail(404, "IPO not found");
    const saved = async () => {
      const [p] = await db.select({ authorId: posts.authorId, image: posts.image }).from(posts).where(eq(posts.id, id));
      if (p && p.authorId !== me) throw fail(409, "Id already used");
      return p;
    };
    let image: string | null = null;
    if (picture) {
      const before = await saved();
      if (before) return { id, image: before.image };
      if (!images) throw fail(503, "Pictures are not available right now");
      const [today] = await db.select({ n: count() }).from(posts).where(and(eq(posts.authorId, me), isNotNull(posts.image), gt(posts.createdAt, new Date(Date.now() - 86_400_000))));
      if (today && today.n >= PICTURES_A_DAY) throw fail(403, `You can post ${PICTURES_A_DAY} pictures a day`);
      image = await images.save(id, picture);
    }
    const added = await db.insert(posts).values({ id, body, topic, ipoId, image, authorId: me }).onConflictDoNothing().returning({ id: posts.id });
    if (!added.length) image = (await saved())?.image ?? null;
    return reply.status(added.length ? 201 : 200).send({ id, image });
  });

  app.post("/v1/posts/:id/comments", { ...writes, schema: { params: Id, body: z.object({ id: z.uuid(), body: Body, parentId: z.uuid().nullish() }) } }, async (req, reply) => {
    const me = await member(req);
    const postId = req.params.id;
    const { id, body, parentId = null } = req.body;
    await needPost(postId);
    if (parentId && !(await db.select({ id: comments.id }).from(comments).where(and(eq(comments.id, parentId), eq(comments.postId, postId)))).length) throw fail(400, "That reply belongs to another post");
    const added = await db.insert(comments).values({ id, postId, parentId, body, authorId: me }).onConflictDoNothing().returning({ id: comments.id });
    if (!added.length && !(await db.select({ id: comments.id }).from(comments).where(and(eq(comments.id, id), eq(comments.authorId, me), eq(comments.postId, postId)))).length) throw fail(409, "Id already used");
    return reply.status(added.length ? 201 : 200).send({ id });
  });

  // Authors can delete only their own: the author is part of the query.
  app.delete("/v1/posts/:id", { schema: { params: Id } }, async (req, reply) => {
    const me = await member(req);
    const mine = and(eq(posts.id, req.params.id), eq(posts.authorId, me));
    const [post] = await db.select({ image: posts.image }).from(posts).where(mine);
    if (!post) throw fail(404, "Post not found");
    if (post.image) await removePicture(req.params.id);
    await db.update(posts).set({ removedAt: new Date(), image: null }).where(mine);
    return reply.status(204).send();
  });
  app.delete("/v1/comments/:id", { schema: { params: Id } }, async (req, reply) => {
    const me = await member(req);
    const done = await db.update(comments).set({ removedAt: new Date() }).where(and(eq(comments.id, req.params.id), eq(comments.authorId, me))).returning({ id: comments.id });
    if (!done.length) throw fail(404, "Comment not found");
    return reply.status(204).send();
  });

  // Votes set a value instead of toggling, so sending one twice is harmless.
  app.put("/v1/posts/:id/vote", { schema: { params: Id, body: Vote } }, async (req, reply) => {
    const me = await member(req);
    await needPost(req.params.id);
    await db.insert(postVotes).values({ postId: req.params.id, userId: me, value: req.body.value })
      .onConflictDoUpdate({ target: [postVotes.postId, postVotes.userId], set: { value: req.body.value } });
    return reply.status(204).send();
  });
  app.put("/v1/comments/:id/vote", { schema: { params: Id, body: Vote } }, async (req, reply) => {
    const me = await member(req);
    await needComment(req.params.id);
    await db.insert(commentVotes).values({ commentId: req.params.id, userId: me, value: req.body.value })
      .onConflictDoUpdate({ target: [commentVotes.commentId, commentVotes.userId], set: { value: req.body.value } });
    return reply.status(204).send();
  });

  app.post("/v1/posts/:id/report", { ...writes, schema: { params: Id, body: Report } }, async (req, reply) => {
    const me = await member(req);
    await needPost(req.params.id);
    await db.insert(reports).values({ targetType: "post", targetId: req.params.id, reporterId: me, reason: req.body.reason }).onConflictDoNothing();
    return reply.status(204).send();
  });
  app.post("/v1/comments/:id/report", { ...writes, schema: { params: Id, body: Report } }, async (req, reply) => {
    const me = await member(req);
    await needComment(req.params.id);
    await db.insert(reports).values({ targetType: "comment", targetId: req.params.id, reporterId: me, reason: req.body.reason }).onConflictDoNothing();
    return reply.status(204).send();
  });

  /** The photo's address changes with every upload, so phones can keep it for good. */
  app.put("/v1/me/avatar", { ...writes, schema: { body: z.object({ picture: Picture(60) }) } }, async (req) => {
    const me = await member(req);
    const { picture } = req.body;
    const image = `/finno8/api/v1/avatars/${me}?v=${Date.now()}`;
    await db.transaction(async (tx) => {
      await tx.insert(avatars).values({ userId: me, webp: picture }).onConflictDoUpdate({ target: avatars.userId, set: { webp: picture } });
      await tx.update(user).set({ image }).where(eq(user.id, me));
    });
    return { image };
  });
  app.delete("/v1/me/avatar", async (req, reply) => {
    const me = await member(req);
    await db.transaction(async (tx) => { await tx.delete(avatars).where(eq(avatars.userId, me)); await tx.update(user).set({ image: null }).where(eq(user.id, me)); });
    return reply.status(204).send();
  });
  app.get("/v1/avatars/:id", { schema: { params: z.object({ id: z.string().min(1).max(64) }) } }, async (req, reply) => {
    const [a] = await db.select({ webp: avatars.webp }).from(avatars).where(eq(avatars.userId, req.params.id));
    if (!a) throw fail(404, "No photo");
    return reply.header("cache-control", "private, max-age=31536000, immutable").header("x-content-type-options", "nosniff").type("image/webp").send(Buffer.from(a.webp, "base64"));
  });

  const UserId = z.object({ id: z.string().min(1).max(64) });
  app.get("/v1/blocks", async (req) => {
    const me = await member(req);
    return { users: await db.select({ id: user.id, name: user.name }).from(blocks).innerJoin(user, eq(user.id, blocks.blockedId)).where(eq(blocks.userId, me)) };
  });
  app.put("/v1/blocks/:id", { schema: { params: UserId } }, async (req, reply) => {
    const me = await member(req);
    if (req.params.id === me) throw fail(400, "You cannot block yourself");
    if (!(await db.select({ id: user.id }).from(user).where(eq(user.id, req.params.id))).length) throw fail(404, "User not found");
    await db.insert(blocks).values({ userId: me, blockedId: req.params.id }).onConflictDoNothing();
    return reply.status(204).send();
  });
  app.delete("/v1/blocks/:id", { schema: { params: UserId } }, async (req, reply) => {
    const me = await member(req);
    await db.delete(blocks).where(and(eq(blocks.userId, me), eq(blocks.blockedId, req.params.id)));
    return reply.status(204).send();
  });

  // For the owner only, using ADMIN_API_KEY.
  app.get("/v1/admin/reports", { onRequest: admin }, async () => {
    const open = await db.select().from(reports).where(isNull(reports.resolvedAt)).orderBy(desc(reports.createdAt)).limit(200);
    const ids = (type: "post" | "comment") => open.filter((r) => r.targetType === type).map((r) => r.targetId);
    const texts = new Map([
      ...await db.select({ id: posts.id, body: posts.body, image: posts.image }).from(posts).where(inArray(posts.id, ids("post"))),
      ...await db.select({ id: comments.id, body: comments.body, image: sql<null>`null` }).from(comments).where(inArray(comments.id, ids("comment"))),
    ].map((t) => [t.id, t]));
    return { reports: open.map((r) => ({ ...r, body: texts.get(r.targetId)?.body ?? null, image: texts.get(r.targetId)?.image ?? null })) };
  });
  /** Closes the reports on an item; `remove` also takes the item down. */
  app.post("/v1/admin/reports/:type/:id", { onRequest: admin, schema: { params: Target, body: z.object({ remove: z.boolean() }) } }, async (req, reply) => {
    const { type, id } = req.params;
    if (req.body.remove && type === "post") {
      const [post] = await db.select({ image: posts.image }).from(posts).where(eq(posts.id, id));
      if (post?.image) await removePicture(id);
      await db.update(posts).set({ removedAt: new Date(), image: null }).where(eq(posts.id, id));
    } else if (req.body.remove) await db.update(comments).set({ removedAt: new Date() }).where(eq(comments.id, id));
    await db.update(reports).set({ resolvedAt: new Date() }).where(and(eq(reports.targetType, type), eq(reports.targetId, id)));
    return reply.status(204).send();
  });

  return app;
}
