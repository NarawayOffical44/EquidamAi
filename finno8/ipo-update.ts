import { and, eq, isNull, lt, lte, or } from "drizzle-orm";
import type { Db } from "./db";
import { detail, ipoLinks, ipoList, logoUrl, nameKey, subscriptions } from "./ipo-parse";
import type { Ipo, IpoStore } from "./ipo-store";
import { jobs } from "./schema";

const IG = "https://www.investorgain.com", CG = "https://www.chittorgarh.com";
const FEED = "https://webnodejs.chittorgarh.com/cloud/report/data-read/21/1/12";
const HOUR = 60 * 60 * 1000, INDIA = 5.5 * HOUR;
const LOGO_KB = 300;

export type Get = (url: string) => Promise<Response>;
/** One page at a time with a pause between them, to go easy on the source websites. */
const slowly: Get = async (url) => {
  await new Promise((done) => setTimeout(done, 1500));
  return fetch(url, { headers: { "User-Agent": "Finno8/1.0" }, signal: AbortSignal.timeout(30_000) });
};

/** Collects every current IPO. A page that fails is reported and skipped, never guessed. */
export async function collect({ get, now, onLogo }: { get: Get; now: Date; onLogo?: (id: string, url: string) => Promise<void> }) {
  const problems: string[] = [];
  const read = async (url: string) => { const r = await get(url); if (!r.ok) throw new Error(`status ${r.status}`); return r.text(); };
  const attempt = async <T>(label: string, run: () => Promise<T>) => { try { return await run(); } catch (e) { problems.push(`${label}: ${e}`); return null; } };

  const today = new Date(now.getTime() + INDIA).toISOString().slice(0, 10);
  const year = Number(today.slice(0, 4)), fy = Number(today.slice(5, 7)) >= 4 ? year : year - 1;
  const rows = ipoList(await read(`${IG}/report/ipo-gmp-live/331/`), today);
  if (!rows.length) throw new Error("The IPO list came back empty");

  const figures: ReturnType<typeof subscriptions> = new Map(), links = new Map<string, string>();
  for (const board of ["mainboard", "sme"]) {
    const found = await attempt(board, async () => subscriptions(await read(`${FEED}/${year}/${fy}-${String(fy + 1).slice(2)}/0/${board}/0?search=&v=1`)));
    for (const [k, v] of found ?? []) figures.set(k, v);
  }
  for (const path of ["/", "/report/ipo-list-by-time-table-and-lot-size/118/mainboard/", "/report/ipo-list-by-time-table-and-lot-size/118/sme/"]) {
    for (const [k, v] of (await attempt(path, async () => ipoLinks(await read(CG + path)))) ?? []) links.set(k, v);
  }

  const ipos: Ipo[] = [];
  for (const { path, times, ...row } of rows) {
    const id = path.split("/")[2], figure = figures.get(nameKey(row.name)), at = figure?.path ?? links.get(nameKey(row.name));
    if (!at) problems.push(`${row.name}: no page found`);
    const html = at ? await attempt(row.name, () => read(CG + at)) : null;
    const info = html ? detail(html) : null;
    if (info && !info.facts.length) problems.push(`${row.name}: page could not be read`);
    const logo = html && logoUrl(html);
    if (logo && onLogo) await attempt(`${row.name} logo`, () => onLogo(id, logo));
    ipos.push({
      ...row, id, listSource: IG + path,
      subscription: figure && figure.total !== null ? { total: figure.total, asOf: figure.asOf, categories: figure.categories, source: "Chittorgarh" }
        : times !== null ? { total: times, asOf: row.updated, categories: [], source: "InvestorGain" } : null,
      detail: info?.facts.length ? info : null, detailSource: at ? CG + at : null,
    });
  }
  return { ipos, problems };
}

/** Fetches the current IPOs into the database. What was known before is kept where a page could not be read this time. */
export async function updateIpos({ ipos, get = slowly, now = new Date(), hasLogo = () => false }: { ipos: IpoStore; get?: Get; now?: Date; hasLogo?: (id: string) => boolean }) {
  const logos = new Map<string, string>();
  const found = await collect({ get, now, onLogo: async (id, url) => {
    if (hasLogo(id) || ipos.all().logos.has(id)) return;
    const r = await get(url);
    const bytes = Buffer.from(await r.arrayBuffer());
    if (!r.ok || !imageType(bytes) || bytes.length > LOGO_KB * 1024) throw new Error(`not usable (status ${r.status}, ${bytes.length} bytes)`);
    logos.set(id, bytes.toString("base64"));
  } });
  const before = new Map(ipos.all().ipos.map((i) => [i.id, i]));
  const added = found.ipos.filter((i) => !before.has(i.id)).map((i) => i.id);
  await ipos.save(found.ipos.map((i) => {
    const old = before.get(i.id);
    return old ? { ...i, detail: i.detail ?? old.detail, detailSource: i.detailSource ?? old.detailSource, subscription: i.subscription ?? old.subscription } : i;
  }));
  for (const [id, logo] of logos) await ipos.saveLogo(id, logo);
  // The list is saved, but with every company page failing the run counts as failed and is tried again.
  if (found.ipos.every((i) => !i.detail)) throw new Error(`No company page could be read. ${found.problems[0] ?? ""}`);
  return { total: found.ipos.length, added, problems: found.problems };
}

/** The picture type from its first bytes, or null when it is not a PNG, JPEG or WebP. */
export function imageType(b: Buffer) {
  const head = b.toString("latin1", 0, 12);
  return head.startsWith("\x89PNG") ? "image/png" : head.startsWith("\xff\xd8\xff") ? "image/jpeg" : head.startsWith("RIFF") && head.endsWith("WEBP") ? "image/webp" : null;
}

/** Runs `job` every two hours. The database remembers it, so restarts do not repeat it, and a failed run is tried again after an hour. */
export async function everyTwoHours<T>(db: Db, name: string, job: () => Promise<T>, now = new Date()) {
  const [mine] = await db.insert(jobs).values({ name, startedAt: now }).onConflictDoUpdate({
    target: jobs.name, set: { startedAt: now },
    setWhere: and(or(isNull(jobs.doneAt), lte(jobs.doneAt, new Date(now.getTime() - 2 * HOUR))), lt(jobs.startedAt, new Date(now.getTime() - HOUR))),
  }).returning();
  if (!mine) return null;
  const result = await job();
  await db.update(jobs).set({ doneAt: now }).where(eq(jobs.name, name));
  return result;
}
