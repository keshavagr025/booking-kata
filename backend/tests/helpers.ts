import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { createDatabase, type SqliteDb } from '../src/db/database';
import { createApp } from '../src/app';
import { seedDatabase } from '../src/db/seed';
import type { AppConfig } from '../src/types';

export const TEST_CONFIG: AppConfig = {
  jwtSecret: 'test-jwt-secret',
  jwtExpiresIn: '1h'
};

export interface TestContext {
  app: ReturnType<typeof createApp>;
  db: SqliteDb;
  dbPath: string;
  cleanup: () => void;
}

export function createTestContext(options?: { seed?: boolean }): TestContext {
  const dbPath = path.join(os.tmpdir(), `event-booking-${Date.now()}-${Math.random().toString(16).slice(2)}.db`);
  const db = createDatabase(dbPath);
  if (options?.seed) {
    seedDatabase(db, { name: 'Admin', email: 'admin@eventhub.com', password: 'Admin@123' });
  }
  const app = createApp(db, TEST_CONFIG);
  return {
    app,
    db,
    dbPath,
    cleanup: () => {
      db.close();
      for (const suffix of ['', '-wal', '-shm']) {
        try {
          fs.unlinkSync(dbPath + suffix);
        } catch {
          // ignore missing temp files
        }
      }
    }
  };
}

export async function registerUser(
  app: TestContext['app'],
  user = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'secret123' }
) {
  const response = await request(app).post('/api/auth/register').send(user);
  return { ...user, token: response.body.token as string, id: response.body.user.id as number, response };
}

export async function loginAdmin(app: TestContext['app']) {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@eventhub.com', password: 'Admin@123' });
  return { token: response.body.token as string, user: response.body.user };
}

export function futureIso(daysAhead = 10): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(19, 0, 0, 0);
  return date.toISOString();
}

export function pastIso(): string {
  const date = new Date();
  date.setDate(date.getDate() - 2);
  return date.toISOString();
}
