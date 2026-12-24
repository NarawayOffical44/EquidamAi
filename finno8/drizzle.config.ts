import { defineConfig } from "drizzle-kit";

export default defineConfig({ dialect: "postgresql", schema: "./finno8/schema.ts", out: "./finno8/drizzle" });
