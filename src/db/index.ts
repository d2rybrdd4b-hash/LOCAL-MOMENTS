import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;
/** Transaktions-Handle oder DB – beide haben dieselbe Query-API. */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export type DbOrTx = DB | Tx;

const globalForDb = globalThis as unknown as { __aocPool?: Pool; __aocDb?: DB };

export function createDb(url: string): { db: DB; pool: Pool } {
  const pool = new Pool({ connectionString: url, max: Number(process.env.DB_POOL_MAX ?? 10) });
  return { db: drizzle(pool, { schema }), pool };
}

function init(): DB {
  if (!globalForDb.__aocDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL ist nicht gesetzt (siehe .env.example)");
    const { db, pool } = createDb(url);
    globalForDb.__aocPool = pool;
    globalForDb.__aocDb = db;
  }
  return globalForDb.__aocDb;
}

/** Lazy initialisiert, damit der Build ohne Datenbank funktioniert. */
export const db: DB = new Proxy({} as DB, {
  get(_t, prop) {
    const real = init() as unknown as Record<string | symbol, unknown>;
    const v = real[prop];
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(real) : v;
  },
});

export { schema };
