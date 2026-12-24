import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

const adminKey = "a".repeat(32);
const IPO = "sagar-defence-engineering-ipo";
const dataFile = join(mkdtempSync(join(tmpdir(), "finno8-")), "data", "ipos.json");
/** The first bytes of a WebP file. */
const WEBP = Buffer.from("RIFF\x24\0\0\0WEBPVP8 ", "latin1").toString("base64");
/** Stands in for Cloudinary. */
const pictures = new Map<string, string>();
const images = { save: async (id: string, webp: string) => { pictures.set(id, webp); return `https://res.cloudinary.com/demo/image/upload/ipo/${id}.webp`; }, remove: async (id: string) => { pictures.delete(id); } };
let app: Awaited<ReturnType<typeof buildApp>>;
let asha: { token: string; id: string }, ben: { token: string; id: string };

type Method = "GET" | "POST" | "PUT" | "DELETE";
/** Reads are made as Asha unless a token is given. */
const call = async (method: Method, url: string, token = method === "GET" ? asha.token : undefined, payload?: object) => {
  const r = await app.inject({ method, url, ...(payload && { payload }), headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: r.statusCode, json: r.body ? JSON.parse(r.body) : null };
};
const signUp = async (name: string) => {
  const r = await call("POST", "/auth/sign-up/email", undefined, { name, email: `${randomUUID()}@example.com`, password: "correct-horse-9" });
  expect(r.status).toBe(200);
  return { token: r.json.token as string, id: r.json.user.id as string };
};
const newPost = async (token: string, ipoId?: string) => {
  const id = randomUUID();
  expect((await call("POST", "/v1/posts", token, { id, body: "Hello", ipoId })).status).toBe(201);
  return id;
};

beforeAll(async () => {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder });
  app = await buildApp({ ipos: await openIpoStore(dataFile, ipoFile), community: { db, auth: createAuth(db, { secret: "s".repeat(32), baseURL: "http://localhost:3000" }, images), images }, adminKey });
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
  for (const url of ["/v1/ipos", "/v1/posts", `/v1/posts/${id}`, `/v1/avatars/${asha.id}`, "/v1/blocks"]) {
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
  expect(json.posts[0].author).toEqual({ id: asha.id, name: "Asha", image: null });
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

test("IPO changes are saved to the file and survive a restart", async () => {
  const add = (id: string) => call("PUT", "/v1/admin/ipos", adminKey, { ipos: [{ id, name: id, board: "SME" }] });
  await Promise.all([add("new-one"), add("new-two")]);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", asha.token)).status).toBe(401);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", adminKey)).status).toBe(204);
  expect((await call("DELETE", "/v1/admin/ipos/new-one", adminKey)).status).toBe(404);
  const reopened = await openIpoStore(dataFile, ipoFile);
  expect([reopened.has("new-one"), reopened.has("new-two"), reopened.all().ipos.length]).toEqual([false, true, 41]);
});

test("without a database nothing is served and the reason is given", async () => {
  const bare = await buildApp({ ipos: await openIpoStore(join(tmpdir(), randomUUID(), "ipos.json"), ipoFile) });
  expect((await bare.inject("/v1/ipos")).statusCode).toBe(503);
  const posts = await bare.inject("/v1/posts");
  expect([posts.statusCode, posts.json().error]).toEqual([503, "The community is not available yet"]);
  expect((await bare.inject({ method: "DELETE", url: `/v1/admin/ipos/${IPO}`, headers: { authorization: "Bearer " } })).statusCode).toBe(401);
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
  const photo = await app.inject({ url: image.replace("/finno8/api", ""), headers: { authorization: `Bearer ${asha.token}` } });
  expect([photo.headers["content-type"], photo.rawPayload]).toEqual(["image/webp", webp]);
  expect((await call("DELETE", "/v1/me/avatar", cara.token)).status).toBe(204);
  expect((await call("GET", `/v1/posts/${id}`)).json.author.image).toBeNull();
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
  expect(await send(one)).toEqual({ status: 201, json: { id: one, image } });
  expect(await send(one)).toEqual({ status: 200, json: { id: one, image } });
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
