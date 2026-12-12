import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository';
import { AppError, type AppConfig, type JwtPayload, type PublicUser } from '../types';
import { nowIso } from '../utils/dates';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly config: AppConfig
  ) {}

  register(input: { name?: unknown; email?: unknown; password?: unknown }): { user: PublicUser; token: string } {
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input?.password === 'string' ? input.password : '';

    if (!name) {
      throw new AppError(400, 'Name is required.');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new AppError(400, 'A valid email address is required.');
    }
    if (!password || password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.');
    }
    if (this.users.findByEmail(email)) {
      throw new AppError(409, 'An account with this email already exists.');
    }

    const user = this.users.create({
      name,
      email,
      passwordHash: bcrypt.hashSync(password, 10),
      role: 'user',
      createdAt: nowIso()
    });

    return { user: this.toPublic(user), token: this.signToken(user) };
  }

  login(input: { email?: unknown; password?: unknown }): { user: PublicUser; token: string } {
    const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input?.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new AppError(400, 'Email and password are required.');
    }

    const user = this.users.findByEmail(email);
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      throw new AppError(401, 'Invalid email or password.');
    }

    return { user: this.toPublic(user), token: this.signToken(user) };
  }

  getMe(userId: number): PublicUser {
    const user = this.users.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.');
    }
    return this.toPublic(user);
  }

  private toPublic(user: { id: number; name: string; email: string; role: PublicUser['role'] }): PublicUser {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  private signToken(user: { id: number; email: string; role: PublicUser['role'] }): string {
    const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role };
    const options: SignOptions = { expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'] };
    return jwt.sign(payload, this.config.jwtSecret, options);
  }
}
