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
  runMigrations(db);
  return db;
}

function runMigrations(db: SqliteDb): void {
  const bookingCols = db.prepare('PRAGMA table_info(bookings)').all() as Array<{ name: string }>;
  if (!bookingCols.some((col) => col.name === 'cancelled_at')) {
    db.exec('ALTER TABLE bookings ADD COLUMN cancelled_at TEXT');
  }

  const eventsMeta = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'events'")
    .get() as { sql?: string } | undefined;

  if (eventsMeta?.sql && eventsMeta.sql.includes("CHECK (category IN ('concert'")) {
    db.pragma('foreign_keys = OFF');
    db.exec(`
      BEGIN TRANSACTION;
      CREATE TABLE events_migrated (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        venue TEXT NOT NULL,
        category TEXT NOT NULL CHECK (LENGTH(TRIM(category)) > 0),
        starts_at TEXT NOT NULL,
        ticket_price REAL NOT NULL CHECK (ticket_price >= 0),
        seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO events_migrated SELECT * FROM events;
      DROP TABLE events;
      ALTER TABLE events_migrated RENAME TO events;
      CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
      CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
      COMMIT;
    `);
    db.pragma('foreign_keys = ON');
  }
}
