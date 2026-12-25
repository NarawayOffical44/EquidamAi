import { and, eq, inArray, isNull, ne, notInArray } from "drizzle-orm";
import type { Db } from "./db";
import { blocks, comments, posts, pushTokens, user } from "./schema";

/** Sends one data message per phone. Returns the phones Firebase says are gone. */
export type Send = (messages: { token: string; data: Record<string, string> }[]) => Promise<string[]>;

/** Firebase Cloud Messaging through Google's own library, loaded only when a message goes out. */
export function firebaseSend(serviceAccount: string): Send {
  let messaging: Promise<import("firebase-admin/messaging").Messaging> | undefined;
  return async (messages) => {
    messaging ??= Promise.all([import("firebase-admin/app"), import("firebase-admin/messaging")]).then(([a, m]) =>
      m.getMessaging(a.getApps().find((x) => x.name === "finno8") ?? a.initializeApp({ credential: a.cert(JSON.parse(serviceAccount)) }, "finno8")));
    const { responses } = await (await messaging).sendEach(messages.map((m) => ({ ...m, android: { priority: "high" as const } })));
    return messages.filter((_, i) => ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(responses[i].error?.code ?? "")).map((m) => m.token);
  };
}

/** Tells the post's author and the person replied to, unless it is their own comment or they blocked the writer. */
export async function notifyComment(db: Db, send: Send, c: { postId: string; parentId: string | null; by: string; body: string }) {
  const [post] = await db.select({ author: posts.authorId }).from(posts).where(and(eq(posts.id, c.postId), isNull(posts.removedAt)));
  const [parent] = c.parentId ? await db.select({ author: comments.authorId }).from(comments).where(eq(comments.id, c.parentId)) : [];
  const repliedTo = parent?.author;
  const people = [...new Set([post?.author, repliedTo].filter((p): p is string => !!p && p !== c.by))];
  if (!people.length) return 0;
  const [writer] = await db.select({ name: user.name }).from(user).where(eq(user.id, c.by));
  const phones = await db.select({ token: pushTokens.token, userId: pushTokens.userId }).from(pushTokens).where(and(inArray(pushTokens.userId, people), ne(pushTokens.userId, c.by),
    notInArray(pushTokens.userId, db.select({ id: blocks.userId }).from(blocks).where(eq(blocks.blockedId, c.by)))));
  if (!phones.length) return 0;
  const body = c.body.length > 140 ? `${c.body.slice(0, 139)}…` : c.body;
  const gone = await send(phones.map((p) => ({ token: p.token, data: { postId: c.postId, title: `${writer?.name ?? "Someone"} ${p.userId === repliedTo ? "replied to you" : "commented on your post"}`, body } })));
  if (gone.length) await db.delete(pushTokens).where(inArray(pushTokens.token, gone));
  return phones.length;
}
