/** Locks this Mac's FINNO8_ settings for the live server and writes them to env.sealed.json, which is safe to commit. */
import { writeFile } from "node:fs/promises";
import { z } from "zod";
import { seal } from "./sealed-env";

async function main() {
  const settings = z.object({ FINNO8_DATABASE_URL: z.string().min(1), FINNO8_AUTH_SECRET: z.string().min(32), FINNO8_ADMIN_KEY: z.string().min(32),
    FINNO8_CLOUDINARY_CLOUD_NAME: z.string().min(1), FINNO8_CLOUDINARY_API_KEY: z.string().min(1), FINNO8_CLOUDINARY_API_SECRET: z.string().min(1), FINNO8_FIREBASE_SERVICE_ACCOUNT: z.string().min(1).optional() }).parse(process.env);
  // Only the server's public key is downloaded; no setting is sent anywhere.
  const res = await fetch("https://equidamai.com/finno8/api/seal-key");
  if (!res.ok) throw new Error(`The live server gave no key (${res.status}). Wait for the deploy to finish, then run this again.`);
  const { key } = z.object({ key: z.string() }).parse(await res.json());
  await writeFile("finno8/env.sealed.json", `${JSON.stringify({ sealed: seal(settings, key) }, null, 2)}\n`);
  console.log("Locked. finno8/env.sealed.json is ready to commit.");
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
