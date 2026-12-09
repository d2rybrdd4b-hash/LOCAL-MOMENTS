import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "../../src/db/index";

export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgres://aoc:aoc@localhost:5432/aoc_test";
  const { db, pool } = createDb(url);
  await pool.query("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
  await migrate(db, { migrationsFolder: "./drizzle" });
  await pool.end();
}
