import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** Accounts and community only. IPO data is in ipo-store.ts. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export const migrationsFolder = "finno8/drizzle";
