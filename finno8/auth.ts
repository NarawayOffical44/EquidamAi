import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { bearer } from "better-auth/plugins";
import type { Db } from "./db";
import * as schema from "./schema";

const checkName = (name: string) => {
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 30) throw new APIError("BAD_REQUEST", { message: "Name must be 2 to 30 characters" });
  return clean;
};

export const createAuth = (db: Db, o: { secret: string; baseURL: string }) => betterAuth({
  ...o,
  basePath: "/auth",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // Stays signed in for six months, counted from the last day the app was used.
  session: { expiresIn: 60 * 60 * 24 * 180 },
  // Many phones share one mobile network address, so a burst of real sign-ups must get through; password guessing is still slowed.
  rateLimit: { customRules: { "/sign-up/email": { window: 60, max: 30 }, "/sign-in/email": { window: 60, max: 20 } } },
  user: { deleteUser: { enabled: true } },
  databaseHooks: { user: {
    create: { before: async (u) => ({ data: { ...u, name: checkName(u.name) } }) },
    update: { before: async (u) => ({ data: typeof u.name === "string" ? { ...u, name: checkName(u.name) } : u }) },
  } },
  plugins: [bearer()],
  telemetry: { enabled: false },
});
export type Auth = ReturnType<typeof createAuth>;
