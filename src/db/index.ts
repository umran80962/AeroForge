import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const rawDbPath = process.env.DATABASE_URL || "./data/aeroforge.db";
const dbPath = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawDbPath);

const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const globalForDb = globalThis as unknown as {
  __aeroforgeSqlite?: Database.Database;
};

function createSqliteConnection(): Database.Database {
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return sqlite;
}

export const sqlite = globalForDb.__aeroforgeSqlite ?? createSqliteConnection();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__aeroforgeSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
export * from "./schema";
