import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { z } from "zod";
import { buildApp, siteLogo } from "./app";
import { sendEmail } from "@/lib/email/client";
import { createAuth, type Mail } from "./auth";
import { cloudinary } from "./images";
import { openIpoStore } from "./ipo-store";
import { everyTwoHours, updateIpos } from "./ipo-update";
import envFile from "./env.sealed.json";
import ipoFile from "./ipos.json";
import * as schema from "./schema";
import { open, publicKeyFor } from "./sealed-env";
import { firebaseSend } from "./push";
import { removeExpired } from "./window";

/** Settings from env.sealed.json. A server that cannot open them runs without the community instead of failing. */
function sealedEnv(secret?: string): Record<string, string> {
  if (!envFile.sealed || !secret) return {};
  try { return open(envFile.sealed, secret); } catch { console.error("finno8_sealed_env_unreadable"); return {}; }
}

/** Uses the site's own email account. */
const mail: Mail = async (to, subject, text) => {
  const { success, error } = await sendEmail({ recipients: { to: [to] }, content: { subject, textBody: text, htmlBody: `<p style="font:16px sans-serif">${text}</p>` }, fromName: "IPO Bell" });
  if (!success) throw new Error(`Finno8 email failed: ${error}`);
};

async function start() {
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const env = z.object({
    FINNO8_DATABASE_URL: z.string().min(1).optional(), FINNO8_AUTH_SECRET: z.string().min(32).optional(), FINNO8_ADMIN_KEY: z.string().min(32).optional(),
    FINNO8_CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(), FINNO8_CLOUDINARY_API_KEY: z.string().min(1).optional(), FINNO8_CLOUDINARY_API_SECRET: z.string().min(1).optional(),
    FINNO8_FIREBASE_SERVICE_ACCOUNT: z.string().min(1).optional(),
    NEXT_PUBLIC_SITE_URL: z.url().default("https://equidamai.com"),
  }).refine((e) => !e.FINNO8_DATABASE_URL || e.FINNO8_AUTH_SECRET, "FINNO8_AUTH_SECRET is needed with FINNO8_DATABASE_URL").parse({ ...sealedEnv(serverSecret), ...process.env });
  const { FINNO8_CLOUDINARY_CLOUD_NAME: cloud, FINNO8_CLOUDINARY_API_KEY: key, FINNO8_CLOUDINARY_API_SECRET: secret } = env;
  const images = cloud && key && secret ? cloudinary({ cloud, key, secret }) : undefined;
  const canMail = !!(process.env.BREVO_SMTP_USER && process.env.BREVO_SMTP_PASSWORD);
  let community;
  if (env.FINNO8_DATABASE_URL && env.FINNO8_AUTH_SECRET) {
    // prepare: false also works behind Supabase's connection pooler.
    const db = drizzle(postgres(env.FINNO8_DATABASE_URL, { prepare: false, max: 10, connect_timeout: 10 }), { schema });
    community = { db, ipos: await openIpoStore(db, ipoFile), auth: createAuth(db, { secret: env.FINNO8_AUTH_SECRET, baseURL: env.NEXT_PUBLIC_SITE_URL }, images, canMail ? mail : undefined), images, mail: canMail, push: env.FINNO8_FIREBASE_SERVICE_ACCOUNT ? firebaseSend(env.FINNO8_FIREBASE_SERVICE_ACCOUNT) : undefined };
  }
  const app = await buildApp({ community, adminKey: env.FINNO8_ADMIN_KEY, sealKey: serverSecret && publicKeyFor(serverSecret) });
  await app.ready();
  if (community) {
    const { db, ipos } = community;
    const clean = () => removeExpired({ ipos, db, images }).then((ids) => { if (ids.length) console.info("finno8_expired_ipos_deleted", ids); })
      .catch((e) => console.error("finno8_cleanup_failed", e));
    void clean();
    setInterval(clean, 24 * 60 * 60 * 1000).unref();
    if (process.env.NODE_ENV === "production") {
      const update = () => everyTwoHours(db, "ipos", () => updateIpos({ ipos, hasLogo: siteLogo })).then((done) => { if (done) console.info("finno8_ipos_updated", done); })
        .catch((e) => console.error("finno8_ipo_update_failed", e));
      void update();
      setInterval(update, 10 * 60 * 1000).unref();
    }
  }
  return { app, community };
}

// One per server process, started by the first request. A failed start is retried on the next one.
const shared = globalThis as { finno8?: ReturnType<typeof start> };
const started = () => (shared.finno8 ??= start().catch((e) => { shared.finno8 = undefined; throw e; }));
export const getFinno8 = async () => (await started()).app;
/** The data behind the share pages. Undefined on a server without a database. */
export const getCommunity = async () => (await started()).community;
