
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { authenticate } from '../../src/middleware/authenticate';
import { requireRole } from '../../src/middleware/authorize';
import { errorHandler } from '../../src/middleware/errorHandler';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/lib/token';

function createAdminApp() {
  const app = express();

  app.get(
    '/api/admin',
    authenticate,
    requireRole('ADMIN'),
    (_req, res) => {
      res.status(200).json({ message: 'Admin access granted' });
    },
  );

  app.use(errorHandler);

  return app;
}

async function createUserAndToken(role: 'USER' | 'ADMIN') {
  const user = await prisma.user.create({
    data: {
      email: `${role.toLowerCase()}-${Date.now()}@example.com`,
      passwordHash: 'test-hash',
      role,
    },
  });

  return signToken(user.id);
}

describe('Role-based authorization middleware', () => {
  it('rejects requests without an authentication token', async () => {
    const response = await request(createAdminApp()).get('/api/admin');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a normal user from an admin-only route', async () => {
    const token = await createUserAndToken('USER');

    const response = await request(createAdminApp())
      .get('/api/admin')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin to access an admin-only route', async () => {
    const token = await createUserAndToken('ADMIN');

    const response = await request(createAdminApp())
      .get('/api/admin')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Admin access granted');
  });
});
