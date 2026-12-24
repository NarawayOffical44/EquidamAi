import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";

export const Ipo = z.looseObject({ id: z.string().regex(/^[a-z0-9-]+$/).max(120), name: z.string().min(1).max(200), board: z.string().max(40) });
export const IpoList = z.array(Ipo).min(1).max(1000);
const IpoFile = z.object({ generatedAt: z.coerce.date(), ipos: z.array(Ipo) });
type Ipo = z.infer<typeof Ipo>;

export type IpoStore = Awaited<ReturnType<typeof openIpoStore>>;

/**
 * All IPO data in one JSON file. Reads come from memory; every change rewrites the file.
 * Starts from `bundled`, or from the saved file when that is newer.
 */
export async function openIpoStore(path: string, bundled: unknown) {
  let current = IpoFile.parse(bundled);
  const text = await readFile(path, "utf8").catch((e: NodeJS.ErrnoException) => { if (e.code === "ENOENT") return null; throw e; });
  if (text) {
    const saved = IpoFile.parse(JSON.parse(text));
    if (saved.generatedAt >= current.generatedAt) current = saved;
  }

  // Changes run one at a time, and a half-written file can never replace a good one.
  let queue: Promise<unknown> = Promise.resolve();
  const change = <T>(edit: (ipos: Map<string, Ipo>) => T): Promise<T> => {
    const run = queue.then(async () => {
      const ipos = new Map(current.ipos.map((i) => [i.id, i]));
      const result = edit(ipos);
      const next = { generatedAt: new Date(), ipos: [...ipos.values()] };
      const temp = `${path}.${randomUUID()}.tmp`;
      await mkdir(dirname(path), { recursive: true });
      await writeFile(temp, JSON.stringify(next));
      await rename(temp, path);
      current = next;
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    all: () => current,
    has: (id: string) => current.ipos.some((i) => i.id === id),
    /** Adds new IPOs and replaces the ones already there. */
    save: (list: Ipo[]) => change((ipos) => { for (const i of list) ipos.set(i.id, i); return new Set(list.map((i) => i.id)).size; }),
    remove: (id: string) => change((ipos) => ipos.delete(id)),
  };
}
