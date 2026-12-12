import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { SCHEMA_SQL } from './schema';

export type SqliteDb = Database.Database;

export function createDatabase(dbPath: string): SqliteDb {
  const directory = path.dirname(dbPath);
  if (directory && directory !== '.' && !fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA_SQL);
  return db;
}
