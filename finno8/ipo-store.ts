import { asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./db";
import { ipos } from "./schema";

export const Ipo = z.looseObject({ id: z.string().regex(/^[a-z0-9-]+$/).max(120), name: z.string().min(1).max(200), board: z.string().max(40) });
export const IpoList = z.array(Ipo).min(1).max(1000);
export type Ipo = z.infer<typeof Ipo>;

export type IpoStore = Awaited<ReturnType<typeof openIpoStore>>;

/** All IPOs, in the database. Reads come from memory, which is refreshed after every change. An empty table starts with `bundled`. */
export async function openIpoStore(db: Db, bundled: { ipos: unknown[] }) {
  const read = async () => {
    const rows = await db.select({ data: ipos.data, updatedAt: ipos.updatedAt, hasLogo: isNotNull(ipos.logo) }).from(ipos).orderBy(desc(sql`coalesce(${ipos.data}->>'open', '')`), asc(ipos.id));
    const list = rows.map((r) => Ipo.parse(r.data));
    return {
      generatedAt: new Date(Math.max(0, ...rows.map((r) => r.updatedAt.getTime()))),
      ipos: list,
      logos: new Set(list.filter((_, n) => rows[n].hasLogo).map((i) => i.id)),
    };
  };
  const write = async (list: Ipo[]) => {
    // The last entry wins when an id comes twice.
    const unique = [...new Map(list.map((i) => [i.id, i])).values()];
    await db.insert(ipos).values(unique.map((data) => ({ id: data.id, data })))
      .onConflictDoUpdate({ target: ipos.id, set: { data: sql`excluded.data`, updatedAt: sql`now()` } });
    return unique.length;
  };

  let current = await read();
  if (!current.ipos.length) { await write(IpoList.parse(bundled.ipos)); current = await read(); }
  const reload = async () => { current = await read(); };

  return {
    all: () => current,
    has: (id: string) => current.ipos.some((i) => i.id === id),
    /** Adds new IPOs and replaces the ones already there. */
    save: async (list: Ipo[]) => { const saved = await write(list); await reload(); return saved; },
    remove: async (id: string) => { await db.delete(ipos).where(eq(ipos.id, id)); await reload(); },
    logo: async (id: string) => (await db.select({ logo: ipos.logo }).from(ipos).where(eq(ipos.id, id)))[0]?.logo ?? null,
    saveLogo: async (id: string, logo: string) => { await db.update(ipos).set({ logo }).where(eq(ipos.id, id)); await reload(); },
  };
}
