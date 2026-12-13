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
    expect(stored.role).toBe('USER');
  });
	
  it('rejects registration when email is missing', async () => {
    const response = await request(createApp())
      .post('/api/auth/register')
      .send({ password: 'Secret123!' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Request validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
      ]),
    );
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejects registration when email format is invalid', async () => {
    const response = await request(createApp())
      .post('/api/auth/register')
      .send({ email: 'invalid-email', password: 'Secret123!' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Request validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
      ]),
    );
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejects registration when password is missing', async () => {
    const response = await request(createApp())
      .post('/api/auth/register')
      .send({ email: 'asha@example.com' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Request validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password' }),
      ]),
    );
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejects registration when password is shorter than 8 characters', async () => {
    const response = await request(createApp())
      .post('/api/auth/register')
      .send({ email: 'asha@example.com', password: 'Short7!' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Request validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password' }),
      ]),
    );
    expect(await prisma.user.count()).toBe(0);
  });

});