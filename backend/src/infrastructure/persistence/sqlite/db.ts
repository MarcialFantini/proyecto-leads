import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

let db: Database<sqlite3.Database, sqlite3.Statement> | null = null;

export async function getDb(): Promise<Database<sqlite3.Database, sqlite3.Statement>> {
  if (db) return db;

  const dbPath = process.env.DB_PATH ?? path.resolve(__dirname, '../../../../data/leads.db');

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.migrate({
    migrationsPath: path.resolve(__dirname, '../migrations'),
  });

  return db;
}
