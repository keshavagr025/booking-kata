import bcrypt from 'bcryptjs';
import type { SqliteDb } from './database';
import { nowIso } from '../utils/dates';

function daysFromNow(days: number, hour = 19): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

export function seedDatabase(
  db: SqliteDb,
  admin: { name: string; email: string; password: string }
): void {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(admin.email);
  if (existing) {
    return;
  }

  const createdAt = nowIso();
  const insertUser = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  insertUser.run(admin.name, admin.email.toLowerCase(), bcrypt.hashSync(admin.password, 10), 'admin', createdAt);
  insertUser.run('Demo Guest', 'guest@eventhub.com', bcrypt.hashSync('Guest@123', 10), 'user', createdAt);

  const insertEvent = db.prepare(
    `INSERT INTO events (
       event_code, name, venue, category, starts_at, ticket_price, seats_available, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const samples: Array<[string, string, string, string, string, number, number]> = [
    ['JAZZ-041', 'Moonlight Jazz Night', 'Blue Note Hall', 'concert', daysFromNow(7, 20), 45, 120],
    ['TECH-202', 'Frontend Frontiers Conference', 'Innovation Center', 'conference', daysFromNow(14, 9), 129, 80],
    ['CUP-018', 'City Derby Finals', 'Riverside Stadium', 'sports', daysFromNow(21, 18), 75, 4],
    ['PLAY-077', 'A Midsummer Night', 'Grand Theatre', 'theatre', daysFromNow(10, 19), 55, 60],
    ['ROCK-303', 'Electric Skyline Tour', 'Harbor Arena', 'concert', daysFromNow(3, 21), 89, 0]
  ];

  for (const sample of samples) {
    insertEvent.run(...sample, createdAt, createdAt);
  }
}
