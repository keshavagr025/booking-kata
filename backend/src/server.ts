import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createDatabase } from './db/database';
import { seedDatabase } from './db/seed';
import { createApp } from './app';

dotenv.config({ path: path.join(__dirname, '../.env') });

const port = Number(process.env.PORT) || 5000;
const dbPath = process.env.DATABASE_PATH || './data/event_booking.db';
const resolved = path.isAbsolute(dbPath) ? dbPath : path.join(process.cwd(), dbPath);

if (!fs.existsSync(path.dirname(resolved))) {
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
}

const db = createDatabase(resolved);
seedDatabase(db, {
  name: process.env.SEED_ADMIN_NAME || 'EventHub Admin',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@eventhub.com',
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123'
});

const app = createApp(db, {
  jwtSecret: process.env.JWT_SECRET || 'dev-only-jwt-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h'
});

app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port}`);
});
