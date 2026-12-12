import bcrypt from 'bcryptjs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';

describe('POST /api/auth/register', () => {
  it('registers a user, stores a bcrypt hash and returns a safe response', async () => {
    const email = 'asha@example.com';
    const password = 'Secret123!';

    const response = await request(createApp()).post('/api/auth/register').send({ email, password });

    // Response: 201 with exactly id, email and createdAt, and nothing password-related.
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      email,
      createdAt: expect.any(String),
    });
    expect(response.text.toLowerCase()).not.toContain('password');
    expect(response.text).not.toContain(password);

    // Database: exactly one user, matching the response, with a hash instead of the password.
    const users = await prisma.user.findMany();
    expect(users).toHaveLength(1);

    const [stored] = users;
    expect(stored.id).toBe(response.body.id);
    expect(stored.email).toBe(email);
    expect(stored.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, stored.passwordHash)).toBe(true);
  });
});