import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { authenticate } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/lib/token';

function createProtectedApp() {
  const app = express();

  app.get('/api/protected', authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  app.use(errorHandler);

  return app;
}

describe('JWT authentication middleware', () => {
  it('rejects a request when the authorization token is missing', async () => {
    const response = await request(createProtectedApp()).get('/api/protected');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a malformed token', async () => {
    const response = await request(createProtectedApp())
      .get('/api/protected')
      .set('Authorization', 'Bearer not.a.valid.token');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an expired token', async () => {
    const expiredToken = jwt.sign(
      {},
      process.env.JWT_SECRET!,
      {
        algorithm: 'HS256',
        subject: '1',
        expiresIn: '-1s',
      },
    );

    const response = await request(createProtectedApp())
      .get('/api/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('allows a valid token and attaches the current user to the request', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'auth-user@example.com',
        passwordHash: 'test-hash',
      },
    });

    const token = signToken(user.id);

    const response = await request(createProtectedApp())
      .get('/api/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: user.id,
      email: user.email,
      role: 'USER',
    });
  });

  it('rejects a valid token when its user no longer exists', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'deleted-user@example.com',
        passwordHash: 'test-hash',
      },
    });

    const token = signToken(user.id);

    await prisma.user.delete({
      where: { id: user.id },
    });

    const response = await request(createProtectedApp())
      .get('/api/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});

