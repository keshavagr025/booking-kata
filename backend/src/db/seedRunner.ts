import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createDatabase } from './database';
import { seedDatabase } from './seed';

dotenv.config({ path: path.join(__dirname, '../../.env') });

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
db.close();

console.log(`Seeded SQLite database at ${resolved}`);
console.log('Admin login: admin@eventhub.com / Admin@123');
console.log('Guest login: guest@eventhub.com / Guest@123');
