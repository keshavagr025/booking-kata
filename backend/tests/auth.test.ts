import request from 'supertest';
import { createTestContext } from './helpers';

describe('Auth API', () => {
  let ctx: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('registers a new user and returns a JWT', async () => {
    const response = await request(ctx.app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'secret123'
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user'
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects duplicate emails', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'secret123'
    });

    const response = await request(ctx.app).post('/api/auth/register').send({
      name: 'Ada Two',
      email: 'ADA@example.com',
      password: 'secret123'
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/already exists/i);
  });

  it('rejects invalid registration payloads', async () => {
    const response = await request(ctx.app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123'
    });

    expect(response.status).toBe(400);
  });

  it('logs in with valid credentials', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'secret123'
    });

    const response = await request(ctx.app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'secret123'
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects invalid login credentials', async () => {
    const response = await request(ctx.app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'wrong'
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toMatch(/invalid/i);
  });

  it('returns the current user for a valid token', async () => {
    const registered = await request(ctx.app).post('/api/auth/register').send({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'secret123'
    });

    const response = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('ada@example.com');
  });

  it('rejects protected routes without a token', async () => {
    const response = await request(ctx.app).get('/api/events');
    expect(response.status).toBe(401);
  });

  it('rejects invalid or malformed JWT tokens', async () => {
    const malformed = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(malformed.status).toBe(401);

    const wrongScheme = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Basic abc123');
    expect(wrongScheme.status).toBe(401);
  });

  it('returns 401 when a valid JWT references a deleted or nonexistent user', async () => {
    const registered = await request(ctx.app).post('/api/auth/register').send({
      name: 'Ghost User',
      email: 'ghost@example.com',
      password: 'secret123'
    });
    ctx.db.prepare('DELETE FROM users WHERE id = ?').run(registered.body.user.id);

    const meRes = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.token}`);
    expect(meRes.status).toBe(401);
  });

  it('ignores client-supplied admin role during public registration', async () => {
    const response = await request(ctx.app).post('/api/auth/register').send({
      name: 'Attempted Escalation',
      email: 'escalate@example.com',
      password: 'secret123',
      role: 'admin'
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
  });
});
