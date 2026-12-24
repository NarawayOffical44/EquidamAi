/** Creates or updates Finno8's own tables (Postgres schema "finno8"). Safe to run again. */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { migrationsFolder } from "./db";
import * as schema from "./schema";

async function main() {
  const url = process.env.FINNO8_DATABASE_URL;
  if (!url) throw new Error("Set FINNO8_DATABASE_URL first");
  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder, migrationsSchema: "finno8_migrations" });
  console.log("Finno8 tables ready");
  await client.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
