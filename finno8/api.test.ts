import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { buildApp } from "./app";
import { createAuth } from "./auth";
import { migrationsFolder } from "./db";
import { openIpoStore } from "./ipo-store";
import ipoFile from "./ipos.json";
import * as schema from "./schema";
import { sharedPost } from "./share";
import { isExpired, removeExpired } from "./window";

const adminKey = "a".repeat(32);
const IPO = "sagar-defence-engineering-ipo";
/** The first bytes of a WebP file. */
const WEBP = Buffer.from("RIFF\x24\0\0\0WEBPVP8 ", "latin1").toString("base64");
/** Stands in for Cloudinary. */
const pictures = new Map<string, string>();
const images = { save: async (id: string, webp: string) => { pictures.set(id, webp); return `https://res.cloudinary.com/demo/image/upload/ipo/${id}.webp`; }, remove: async (id: string) => { pictures.delete(id); } };
/** Stands in for Firebase: keeps what would be sent, and calls the phones in `gone` uninstalled. */
const pushed: { token: string; data: Record<string, string> }[] = [];
const gone = new Set<string>();
const push = async (m: typeof pushed) => { pushed.push(...m); return m.filter((x) => gone.has(x.token)).map((x) => x.token); };
let db: ReturnType<typeof newDb>;
const newDb = () => drizzle(new PGlite(), { schema });
let ipos: Awaited<ReturnType<typeof openIpoStore>>;
let app: Awaited<ReturnType<typeof buildApp>>;
let asha: { token: string; id: string }, ben: { token: string; id: string };

type Method = "GET" | "POST" | "PUT" | "DELETE";
/** Reads are made as Asha unless a token is given. */
const call = async (method: Method, url: string, token = method === "GET" ? asha.token : undefined, payload?: object) => {
  const r = await app.inject({ method, url, ...(payload && { payload }), headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: r.statusCode, json: r.body ? JSON.parse(r.body) : null };
};
/** The latest email to each address. */
const inbox = new Map<string, string>();
const codeFor = (email: string) => inbox.get(email)?.match(/^\d{6}/)?.[0];
const PASSWORD = "correct-horse-9";
const register = (name: string, email: string) => call("POST", "/auth/sign-up/email", undefined, { name, email, password: PASSWORD });
const confirm = (email: string, otp = codeFor(email)) => call("POST", "/auth/email-otp/verify-email", undefined, { email, otp });
const signUp = async (name: string) => {
  const email = `${randomUUID()}@example.com`;
  expect((await register(name, email)).status).toBe(200);
  const r = await confirm(email);
  expect(r.status).toBe(200);
  return { token: r.json.token as string, id: r.json.user.id as string, email };
};
const newPost = async (token: string, ipoId?: string) => {
  const id = randomUUID();
  expect((await call("POST", "/v1/posts", token, { id, body: "Hello", ipoId })).status).toBe(201);
  return id;
};

beforeAll(async () => {
  db = newDb();
  await migrate(db, { migrationsFolder });
  ipos = await openIpoStore(db, ipoFile);
  app = await buildApp({ community: { db, ipos, auth: createAuth(db, { secret: "s".repeat(32), baseURL: "http://localhost:3000" }, images, async (to, _subject, text) => { inbox.set(to, text); }), images, push }, adminKey });
  [asha, ben] = [await signUp("Asha"), await signUp("Ben")];
}, 60_000);

test("IPOs come back as collected, each with a logo file", async () => {
  const { json } = await call("GET", "/v1/ipos");
  expect(json.ipos).toHaveLength(40);
  const ipo = json.ipos.find((i: { id: string }) => i.id === IPO);
  expect(ipo).toMatchObject({ name: "Sagar Defence Engineering", logo: `/finno8/logos/${IPO}.png` });
  expect(json.ipos.every((i: { logo: string }) => existsSync(`public${i.logo}`))).toBe(true);
});

test("nothing can be read or written without a valid login", async () => {
  const id = await newPost(asha.token);
  for (const url of ["/v1/ipos", "/v1/posts", `/v1/posts/${id}`, "/v1/blocks"]) {
    expect((await app.inject({ url })).statusCode, url).toBe(401);
    expect((await app.inject({ url, headers: { authorization: "Bearer made-up" } })).statusCode, url).toBe(401);
  }
  expect((await call("POST", "/v1/posts", undefined, { id: randomUUID(), body: "x" })).status).toBe(401);
});

test("names outside 2 to 30 characters are refused", async () => {
  const r = await call("POST", "/auth/sign-up/email", undefined, { name: "x", email: "x@example.com", password: "correct-horse-9" });
  expect(r.status).toBe(400);
});

test("retrying a post does not duplicate it, and another user cannot reuse its id", async () => {
  const id = await newPost(asha.token, IPO);
  expect((await call("POST", "/v1/posts", asha.token, { id, body: "Hello", ipoId: IPO })).status).toBe(200);
  expect((await call("POST", "/v1/posts", ben.token, { id, body: "Mine" })).status).toBe(409);
  const { json } = await call("GET", `/v1/posts?ipoId=${IPO}`);
  expect(json.posts.map((p: { id: string }) => p.id)).toEqual([id]);
  const again = await call("POST", "/v1/posts", asha.token, { id, body: "Hello", ipoId: IPO });
  expect(again.json.createdAt).toBe(json.posts[0].createdAt);
  expect(json.posts[0].author).toEqual({ id: asha.id, name: "Asha", image: null });
});

test("a comment is answered with the server's time, the same on a retry", async () => {
  const post = await newPost(asha.token, IPO), id = randomUUID();
  const send = () => call("POST", `/v1/posts/${post}/comments`, ben.token, { id, body: "Hi" });
  const first = await send();
  expect(first.json.createdAt).toBe((await call("GET", `/v1/posts/${post}`)).json.comments[0].createdAt);
  expect((await send()).json.createdAt).toBe(first.json.createdAt);
});

test("a shared post shows only public fields, and nothing once removed", async () => {
  const id = await newPost(asha.token, IPO);
  expect(Object.keys((await sharedPost(db, id))!).sort()).toEqual(["author", "body", "commentCount", "createdAt", "id", "image", "ipoId", "score"]);
  expect(await sharedPost(db, "not-an-id")).toBeNull();
  await call("DELETE", `/v1/posts/${id}`, asha.token);
  expect(await sharedPost(db, id)).toBeNull();
});

test("a repeated vote counts once and zero clears it", async () => {
  const id = await newPost(asha.token);
  const vote = (value: number) => call("PUT", `/v1/posts/${id}/vote`, ben.token, { value });
  await vote(1); await vote(1);
  expect((await call("GET", `/v1/posts/${id}`, ben.token)).json).toMatchObject({ score: 1, myVote: 1 });
  await vote(0);
  expect((await call("GET", `/v1/posts/${id}`, ben.token)).json).toMatchObject({ score: 0, myVote: 0 });
  expect((await vote(5)).status).toBe(400);
});

test("replies must stay in their own post", async () => {
  const [one, two] = [await newPost(asha.token), await newPost(asha.token)];
  const parentId = randomUUID();
  expect((await call("POST", `/v1/posts/${one}/comments`, ben.token, { id: parentId, body: "First" })).status).toBe(201);
  expect((await call("POST", `/v1/posts/${two}/comments`, ben.token, { id: randomUUID(), body: "Stray", parentId })).status).toBe(400);
  expect((await call("POST", `/v1/posts/${one}/comments`, asha.token, { id: randomUUID(), body: "Reply", parentId })).status).toBe(201);
  expect((await call("GET", `/v1/posts/${one}`)).json.comments.map((c: { body: string }) => c.body)).toEqual(["First", "Reply"]);
});

test("only the author can delete", async () => {
  const id = await newPost(asha.token);
  expect((await call("DELETE", `/v1/posts/${id}`, ben.token)).status).toBe(404);
  expect((await call("DELETE", `/v1/posts/${id}`, asha.token)).status).toBe(204);
  expect((await call("GET", `/v1/posts/${id}`)).status).toBe(404);
});

test("blocking hides posts from the blocker only", async () => {
  const cara = await signUp("Cara");
  const id = await newPost(cara.token);
  await call("PUT", `/v1/blocks/${cara.id}`, ben.token);
  expect((await call("GET", `/v1/posts/${id}`, ben.token)).status).toBe(404);
  expect((await call("GET", `/v1/posts/${id}`, asha.token)).status).toBe(200);
  await call("DELETE", `/v1/blocks/${cara.id}`, ben.token);
  expect((await call("GET", `/v1/posts/${id}`, ben.token)).status).toBe(200);
});

test("the owner sees reports and can take a post down", async () => {
  const id = await newPost(asha.token);
  expect((await call("POST", `/v1/posts/${id}/report`, ben.token, { reason: "Spam" })).status).toBe(204);
  expect((await call("POST", `/v1/posts/${id}/report`, ben.token, { reason: "User: Harassment" })).status).toBe(204);
  expect((await call("GET", "/v1/admin/reports", adminKey)).json.reports).toMatchObject([{ targetId: id, reason: "User: Harassment" }]);
  await call("POST", `/v1/posts/${id}/report`, ben.token, { reason: "Spam" });
  expect((await call("GET", "/v1/admin/reports", ben.token)).status).toBe(401);
  expect((await call("GET", "/v1/admin/reports", adminKey)).json.reports).toMatchObject([{ targetId: id, reason: "Spam", body: "Hello" }]);
  expect((await call("POST", `/v1/admin/reports/post/${id}`, adminKey, { remove: true })).status).toBe(204);
  expect((await call("GET", `/v1/posts/${id}`)).status).toBe(404);
  expect((await call("GET", "/v1/admin/reports", adminKey)).json.reports).toEqual([]);
});

test("pages follow on without gaps or repeats", async () => {
  const seen: string[] = [];
  let next: string | null = null;
  do {
    const { json } = await call("GET", `/v1/posts?limit=2${next ? `&before=${next}` : ""}`);
    seen.push(...json.posts.map((p: { id: string }) => p.id)); next = json.next;
  } while (next);
  const all = (await call("GET", "/v1/posts?limit=50")).json.posts.map((p: { id: string }) => p.id);
  expect(all.length).toBeGreaterThan(2);
  expect(seen).toEqual(all);
});

test("the owner can refresh IPO data", async () => {
  const body = { ipos: [{ id: IPO, name: "Renamed", board: "Mainboard" }] };
  expect((await call("PUT", "/v1/admin/ipos", asha.token, body)).status).toBe(401);
  expect((await call("PUT", "/v1/admin/ipos", adminKey, body)).json).toEqual({ saved: 1 });
  expect((await call("GET", "/v1/ipos")).json.ipos).toHaveLength(40);
});

test("deleting an account removes its posts", async () => {
  const dev = await signUp("Dev");
  const id = await newPost(dev.token);
  expect((await call("POST", "/auth/delete-user", dev.token, { password: "correct-horse-9" })).status).toBe(200);
  expect((await call("GET", `/v1/posts/${id}`)).status).toBe(404);
});

test("IPO changes are saved to the database and survive a restart", async () => {
  const add = (id: string) => call("PUT", "/v1/admin/ipos", adminKey, { ipos: [{ id, name: id, board: "SME" }] });
  await Promise.all([add("new-one"), add("new-two")]);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", asha.token)).status).toBe(401);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", adminKey)).status).toBe(204);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", adminKey)).status).toBe(404);
  const reopened = await openIpoStore(db, ipoFile);
  expect([reopened.has("new-one"), reopened.has("new-two"), reopened.all().ipos.length]).toEqual([false, true, 41]);
});

test("without a database nothing is served and the reason is given", async () => {
  const bare = await buildApp({});
  expect((await bare.inject("/v1/ipos")).statusCode).toBe(503);
  const posts = await bare.inject("/v1/posts");
  expect([posts.statusCode, posts.json().error]).toEqual([503, "The community is not available yet"]);
});

test("without an admin key the owner routes stay shut", async () => {
  const keyless = await buildApp({ community: { db, ipos, auth: createAuth(db, { secret: "s".repeat(32), baseURL: "http://localhost:3000" }) } });
  expect((await keyless.inject({ method: "DELETE", url: `/v1/admin/ipos/${IPO}`, headers: { authorization: "Bearer " } })).statusCode).toBe(401);
});

test("an unchanged IPO list is not sent twice", async () => {
  const first = await app.inject({ url: "/v1/ipos", headers: { authorization: `Bearer ${asha.token}` } });
  const again = await app.inject({ url: "/v1/ipos", headers: { authorization: `Bearer ${asha.token}`, "if-none-match": `W/${first.headers.etag}` } });
  expect([again.statusCode, again.body]).toEqual([304, ""]);
});

test("a profile photo shows on posts, and only our own route can set it", async () => {
  const cara = await signUp("Cara");
  const webp = Buffer.from(WEBP, "base64");
  expect((await call("PUT", "/v1/me/avatar", undefined, { picture: webp.toString("base64") })).status).toBe(401);
  expect((await call("PUT", "/v1/me/avatar", cara.token, { picture: Buffer.from("<svg>").toString("base64") })).status).toBe(400);
  const { image } = (await call("PUT", "/v1/me/avatar", cara.token, { picture: webp.toString("base64") })).json;
  await call("POST", "/auth/update-user", cara.token, { name: "Cara B", image: "https://evil.example/track.png" });
  const id = await newPost(cara.token);
  expect((await call("GET", `/v1/posts/${id}`)).json.author).toEqual({ id: cara.id, name: "Cara B", image });
  const stored = () => [...pictures.keys()].filter((k) => image.includes(k) || second.includes(k));
  const second: string = (await call("PUT", "/v1/me/avatar", cara.token, { picture: WEBP })).json.image;
  expect(second).not.toBe(image);
  // Only the newest photo is kept.
  expect(stored().map((k) => second.includes(k))).toEqual([true]);
  expect((await call("DELETE", "/v1/me/avatar", cara.token)).status).toBe(204);
  expect((await call("GET", `/v1/posts/${id}`)).json.author.image).toBeNull();
  expect(stored()).toEqual([]);
  const last: string = (await call("PUT", "/v1/me/avatar", cara.token, { picture: WEBP })).json.image;
  expect((await call("POST", "/auth/delete-user", cara.token, { password: PASSWORD })).status).toBe(200);
  expect([...pictures.keys()].some((k) => last.includes(k))).toBe(false);
});

test("many people posting, voting and reading at once lose nothing", async () => {
  const people = await Promise.all(Array.from({ length: 25 }, (_, i) => signUp(`User ${i}`)));
  const post = await newPost(asha.token);
  await Promise.all(people.flatMap((p) => [
    call("PUT", `/v1/posts/${post}/vote`, p.token, { value: 1 }), call("PUT", `/v1/posts/${post}/vote`, p.token, { value: 1 }),
    call("POST", `/v1/posts/${post}/comments`, p.token, { id: randomUUID(), body: "Hi" }), call("GET", "/v1/posts", p.token),
  ]));
  expect((await call("GET", `/v1/posts/${post}`)).json).toMatchObject({ score: 25, commentCount: 25 });
}, 60_000);

test("totals on a post stay right through vote changes, removals and deleted accounts", async () => {
  const eve = await signUp("Eve");
  const post = await newPost(asha.token);
  const totals = async () => { const { json } = await call("GET", `/v1/posts/${post}`); return [json.score, json.commentCount, json.comments[0]?.score]; };
  const [mine, hers] = [randomUUID(), randomUUID()];
  await call("POST", `/v1/posts/${post}/comments`, ben.token, { id: mine, body: "One" });
  await call("POST", `/v1/posts/${post}/comments`, eve.token, { id: hers, body: "Two", parentId: mine });
  for (const url of [`/v1/posts/${post}/vote`, `/v1/comments/${mine}/vote`]) { await call("PUT", url, ben.token, { value: 1 }); await call("PUT", url, eve.token, { value: 1 }); }
  expect(await totals()).toEqual([2, 2, 2]);
  await call("PUT", `/v1/posts/${post}/vote`, ben.token, { value: -1 });
  expect(await totals()).toEqual([0, 2, 2]);
  await call("DELETE", `/v1/comments/${mine}`, ben.token);
  expect((await totals())[1]).toBe(1);
  await call("POST", "/auth/delete-user", eve.token, { password: "correct-horse-9" });
  expect(await totals()).toEqual([-1, 0, 1]);
});

test("the open feed and IPO communities are kept apart", async () => {
  const fay = await signUp("Fay");
  const [open, group] = [await newPost(fay.token), await newPost(fay.token, IPO)];
  const ids = async (query: string) => (await call("GET", `/v1/posts?limit=50&${query}`, fay.token)).json.posts.map((p: { id: string }) => p.id);
  const feed = await ids("view=feed");
  expect([feed.includes(open), feed.includes(group)]).toEqual([true, false]);
  const community = await ids(`ipoId=${IPO}`);
  expect([community.includes(open), community.includes(group)]).toEqual([false, true]);
  expect((await ids("view=mine")).sort()).toEqual([group, open].sort());
});

test("a picture is kept with its post, and goes when the post or account goes", async () => {
  const gita = await signUp("Gita");
  const send = (id: string, picture = WEBP, token = gita.token) => call("POST", "/v1/posts", token, { id, body: "Look", picture });
  const [one, two, three] = [randomUUID(), randomUUID(), randomUUID()];
  const image = `https://res.cloudinary.com/demo/image/upload/ipo/${one}.webp`;
  expect(await send(one)).toEqual({ status: 201, json: { id: one, image, createdAt: expect.any(String) } });
  expect(await send(one)).toEqual({ status: 200, json: { id: one, image, createdAt: expect.any(String) } });
  expect((await send(one, undefined, ben.token)).status).toBe(409);
  expect((await call("GET", `/v1/posts/${one}`, ben.token)).json.image).toBe(image);
  expect((await call("DELETE", `/v1/posts/${one}`, ben.token)).status).toBe(404);
  expect(pictures.has(one)).toBe(true);
  expect((await call("DELETE", `/v1/posts/${one}`, gita.token)).status).toBe(204);
  expect(pictures.has(one)).toBe(false);
  await send(two); await send(three);
  expect((await call("POST", `/v1/admin/reports/post/${two}`, adminKey, { remove: true })).status).toBe(204);
  expect([pictures.has(two), pictures.has(three)]).toEqual([false, true]);
  expect((await call("POST", "/auth/delete-user", gita.token, { password: "correct-horse-9" })).status).toBe(200);
  expect(pictures.has(three)).toBe(false);
});

test("only small WebP pictures, and 20 a day for each person", async () => {
  const hari = await signUp("Hari");
  const send = (picture: string) => call("POST", "/v1/posts", hari.token, { id: randomUUID(), body: "Look", picture });
  expect((await send(Buffer.from("<svg/>").toString("base64"))).status).toBe(400);
  expect((await send("/9j/4AAQ")).status).toBe(400);
  const sized = (kb: number) => Buffer.concat([Buffer.from(WEBP, "base64"), Buffer.alloc(kb * 1024 - 16)]).toString("base64");
  expect((await send(sized(161))).status).toBe(400);
  expect((await send(sized(160))).status).toBe(201);
  for (let i = 0; i < 19; i++) expect((await send(WEBP)).status).toBe(201);
  expect((await send(WEBP)).status).toBe(403);
});

test("a token stops working the moment its owner signs out", async () => {
  const ira = await signUp("Ira");
  expect((await call("GET", "/v1/blocks", ira.token)).status).toBe(200);
  expect((await call("POST", "/auth/sign-out", ira.token, {})).status).toBe(200);
  expect((await call("GET", "/v1/blocks", ira.token)).status).toBe(401);
});

test("a new account works only after its email code is entered", async () => {
  const email = `${randomUUID()}@example.com`;
  expect((await register("Jai", email)).json.token).toBeNull();
  const login = () => call("POST", "/auth/sign-in/email", undefined, { email, password: PASSWORD });
  expect(await login()).toMatchObject({ status: 403, json: { code: "EMAIL_NOT_VERIFIED" } });
  const right = codeFor(email)!;
  expect((await confirm(email, right === "000000" ? "111111" : "000000")).status).toBe(400);
  const { status, json } = await confirm(email, right);
  expect([status, json.user.email]).toEqual([200, email]);
  expect((await call("GET", "/v1/blocks", json.token)).status).toBe(200);
  expect((await login()).status).toBe(200);
});

test("signing up with a taken email changes nothing and tells its owner", async () => {
  const kim = await signUp("Kim");
  expect((await register("Someone", kim.email)).json.token).toBeNull();
  expect(inbox.get(kim.email)).toContain("already has an IPO Bell account");
  expect((await call("GET", "/v1/blocks", kim.token)).status).toBe(200);
});

test("a forgotten password is replaced with an email code, and old logins end", async () => {
  const lee = await signUp("Lee");
  expect((await call("POST", "/auth/email-otp/request-password-reset", undefined, { email: lee.email })).status).toBe(200);
  const reset = (otp?: string) => call("POST", "/auth/email-otp/reset-password", undefined, { email: lee.email, otp, password: "new-horse-10" });
  const right = codeFor(lee.email)!;
  expect((await reset(right === "000000" ? "111111" : "000000")).status).toBe(400);
  expect((await reset(right)).status).toBe(200);
  expect((await reset(right)).status).toBe(400);
  expect((await call("GET", "/v1/blocks", lee.token)).status).toBe(401);
  const login = (password: string) => call("POST", "/auth/sign-in/email", undefined, { email: lee.email, password });
  expect([(await login(PASSWORD)).status, (await login("new-horse-10")).status]).toEqual([401, 200]);
  const stranger = `${randomUUID()}@example.com`;
  expect((await call("POST", "/auth/email-otp/request-password-reset", undefined, { email: stranger })).status).toBe(200);
  expect(inbox.has(stranger)).toBe(false);
});

test("an IPO is kept for exactly one year after its last known date", () => {
  const now = new Date("2027-12-25T10:00:00Z");
  expect(isExpired({ listing: "2026-12-24" }, now)).toBe(true);
  expect(isExpired({ listing: "2026-12-25" }, now)).toBe(false);
  expect(isExpired({ listing: "2026-12-26" }, now)).toBe(false);
  // Listing counts first, then closing, then opening.
  expect(isExpired({ open: "2026-12-20", close: "2026-12-24", listing: "2026-12-30" }, now)).toBe(false);
  expect(isExpired({ open: "2026-12-20", close: "2026-12-24", listing: null }, now)).toBe(true);
  expect(isExpired({}, now)).toBe(false);
});

test("an expired IPO is deleted with its conversations and photos, and nothing else is", async () => {
  const at = { now: new Date("2027-12-25T10:00:00Z") };
  const add = (id: string, listing: string) => call("PUT", "/v1/admin/ipos", adminKey, { ipos: [{ id, name: id, board: "SME", listing }] });
  await add("old-one", "2026-12-24"); await add("kept-one", "2027-06-01");
  const old = randomUUID();
  expect((await call("POST", "/v1/posts", asha.token, { id: old, body: "Old", ipoId: "old-one", picture: WEBP })).status).toBe(201);
  const reply = randomUUID();
  await call("POST", `/v1/posts/${old}/comments`, ben.token, { id: reply, body: "Reply" });
  await call("PUT", `/v1/posts/${old}/vote`, ben.token, { value: 1 });
  await call("POST", `/v1/posts/${old}/report`, ben.token, { reason: "Spam" });
  await call("POST", `/v1/comments/${reply}/report`, asha.token, { reason: "Spam" });
  const kept = await newPost(asha.token, "kept-one"), feed = await newPost(asha.token);
  expect(pictures.has(old)).toBe(true);

  // Without the photo storage nothing is half deleted.
  const only = { ...ipos, all: () => ({ ...ipos.all(), ipos: ipos.all().ipos.filter((i) => ["old-one", "kept-one"].includes(i.id)) }) };
  await expect(removeExpired({ ipos: only, db, ...at })).rejects.toThrow("Photos cannot be deleted");
  expect((await call("GET", `/v1/posts/${old}`)).status).toBe(200);

  expect(await removeExpired({ ipos: only, db, images, ...at })).toEqual(["old-one"]);
  expect([ipos.has("old-one"), ipos.has("kept-one"), pictures.has(old)]).toEqual([false, true, false]);
  expect((await call("GET", `/v1/posts/${old}`)).status).toBe(404);
  const left = [await db.select().from(schema.comments), await db.select().from(schema.postVotes), await db.select().from(schema.reports)].flat();
  expect(JSON.stringify(left)).not.toMatch(new RegExp(`${old}|${reply}`));
  for (const id of [kept, feed]) expect((await call("GET", `/v1/posts/${id}`)).status).toBe(200);
  expect(await removeExpired({ ipos: only, db, images, ...at })).toEqual([]);
});

test("the post's author and the person replied to get a notification, the writer does not", async () => {
  const [bens, ashas] = ["ben-phone-".padEnd(30, "b"), "asha-phone-".padEnd(30, "a")];
  expect((await call("PUT", "/v1/me/push-token", ben.token, { token: bens })).status).toBe(204);
  expect((await call("PUT", "/v1/me/push-token", asha.token, { token: ashas })).status).toBe(204);
  const post = await newPost(ben.token);
  pushed.length = 0;
  const first = randomUUID();
  await call("POST", `/v1/posts/${post}/comments`, asha.token, { id: first, body: "Applying for two lots" });
  expect(pushed).toEqual([{ token: bens, data: { postId: post, title: "Asha commented on your post", body: "Applying for two lots" } }]);
  pushed.length = 0;
  await call("POST", `/v1/posts/${post}/comments`, ben.token, { id: randomUUID(), body: "Same", parentId: first });
  expect(pushed.map((m) => [m.token, m.data.title])).toEqual([[ashas, "Ben replied to you"]]);
  // A retried upload sends nothing twice.
  pushed.length = 0;
  await call("POST", `/v1/posts/${post}/comments`, asha.token, { id: first, body: "Applying for two lots" });
  expect(pushed).toEqual([]);
  // Signing out on a phone stops them; an uninstalled app's phone is forgotten.
  expect((await call("POST", "/v1/me/push-token/remove", asha.token, { token: ashas })).status).toBe(204);
  gone.add(bens);
  await call("POST", `/v1/posts/${post}/comments`, asha.token, { id: randomUUID(), body: "Again" });
  expect((await db.select().from(schema.pushTokens)).filter((t) => [bens, ashas].includes(t.token))).toEqual([]);
});

test("someone who blocked the writer gets no notification", async () => {
  const carl = await signUp("Carl"), token = "carl-phone-".padEnd(30, "c");
  await call("PUT", "/v1/me/push-token", carl.token, { token });
  const post = await newPost(carl.token);
  await call("PUT", `/v1/blocks/${asha.id}`, carl.token);
  pushed.length = 0;
  await call("POST", `/v1/posts/${post}/comments`, asha.token, { id: randomUUID(), body: "Hi" });
  expect(pushed).toEqual([]);
});

test("Google sign-in takes only a token Google signed for this app", async () => {
  const forged = [{ alg: "RS256", kid: "x" }, { aud: "489980732162-f18nckpe3oenffuhh62f4u9vadvqfrql.apps.googleusercontent.com", email: "x@example.com" }]
    .map((p) => Buffer.from(JSON.stringify(p)).toString("base64url")).join(".") + ".c2ln";
  const r = await call("POST", "/auth/sign-in/social", undefined, { provider: "google", idToken: { token: forged } });
  expect(r.status).toBe(401);
  expect(r.json.token).toBeUndefined();
});
