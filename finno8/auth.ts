import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { bearer, emailOTP } from "better-auth/plugins";
import { and, eq, isNotNull } from "drizzle-orm";
import type { Db } from "./db";
import { type Images, photoId } from "./images";
import * as schema from "./schema";

const checkName = (name: string) => {
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 30) throw new APIError("BAD_REQUEST", { message: "Name must be 2 to 30 characters" });
  return clean;
};

/** Sends one plain email. */
export type Mail = (to: string, subject: string, text: string) => Promise<void>;
const CODE_MINUTES = 10;
/** Firebase project bell-66151's web client. Public: it is also inside the app. The app signs in with Google on the phone and sends the ID token here, so no client secret is used. */
export const GOOGLE_CLIENT_ID = "489980732162-f18nckpe3oenffuhh62f4u9vadvqfrql.apps.googleusercontent.com";

/** Without [mail], accounts work as before but emails are not checked and passwords cannot be reset. */
export const createAuth = (db: Db, o: { secret: string; baseURL: string }, images?: Images, mail?: Mail) => betterAuth({
  ...o,
  basePath: "/auth",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // The sign-in and its user come back in one query instead of two.
  advanced: { database: { joins: true } },
  emailAndPassword: {
    enabled: true, minPasswordLength: 8, requireEmailVerification: !!mail, revokeSessionsOnPasswordReset: true,
    // The app is told the same thing either way, so nobody can find out who has an account.
    onExistingUserSignUp: async ({ user }) => mail?.(user.email, "You already have an IPO Bell account", "This email already has an IPO Bell account. Open the app and log in, or tap Forgot password to set a new one."),
  },
  // Google has already checked the email, so the same person signing in either way gets one account.
  socialProviders: { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: "" } },
  account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
  emailVerification: { sendOnSignUp: !!mail, sendOnSignIn: !!mail, autoSignInAfterVerification: true },
  // Stays signed in for six months, counted from the last day the app was used.
  session: { expiresIn: 60 * 60 * 24 * 180 },
  // Many phones share one mobile network address, so a burst of real sign-ups must get through; password guessing is still slowed.
  rateLimit: { customRules: { "/sign-up/email": { window: 60, max: 30 }, "/sign-in/email": { window: 60, max: 20 }, "/sign-in/social": { window: 60, max: 20 },
    "/email-otp/*": { window: 60, max: 10 } } },
  user: { deleteUser: { enabled: true, beforeDelete: async (u) => {
    // If a picture cannot be deleted, the account stays, so trying again finishes the job.
    const mine = await db.select({ id: schema.posts.id }).from(schema.posts).where(and(eq(schema.posts.authorId, u.id), isNotNull(schema.posts.image)));
    if (mine.length && !images) throw new APIError("SERVICE_UNAVAILABLE", { message: "Please try again later" });
    for (const p of mine) await images?.remove(p.id);
    const photo = photoId(u.image);
    if (photo) await images?.remove(photo);
  } } },
  databaseHooks: { user: {
    create: { before: async (u) => ({ data: { ...u, name: checkName(u.name) } }) },
    update: { before: async (u) => ({ data: typeof u.name === "string" ? { ...u, name: checkName(u.name) } : u }) },
  } },
  plugins: [bearer(), emailOTP({
    overrideDefaultEmailVerification: true, disableSignUp: true, storeOTP: "hashed", expiresIn: CODE_MINUTES * 60, allowedAttempts: 5,
    sendVerificationOTP: async ({ email, otp, type }) => {
      if (!mail) throw new APIError("SERVICE_UNAVAILABLE", { message: "Email is not available right now" });
      await mail(email, `${otp} is your IPO Bell code`, `${otp} is your code to ${type === "forget-password" ? "reset your IPO Bell password" : "confirm your email on IPO Bell"}. It works for ${CODE_MINUTES} minutes. If you did not ask for it, ignore this email.`);
    },
  })],
  telemetry: { enabled: false },
});
export type Auth = ReturnType<typeof createAuth>;
