import type { SqliteDb } from '../db/database';
import type { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export class UserRepository {
  constructor(private readonly db: SqliteDb) {}

  findByEmail(email: string): User | undefined {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE')
      .get(email) as UserRow | undefined;
    return row ? mapUser(row) : undefined;
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? mapUser(row) : undefined;
  }

  create(data: { name: string; email: string; passwordHash: string; role: UserRole; createdAt: string }): User {
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES (@name, @email, @passwordHash, @role, @createdAt)`
      )
      .run(data);

    return this.findById(Number(result.lastInsertRowid))!;
  }
}
