import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { hashPassword } from '../../src/lib/password';
import { prisma } from '../../src/lib/prisma';

const LOGIN_URL = '/api/auth/login';
const email = 'asha@example.com';
const password = 'Secret123!';

describe('POST /api/auth/login', () => {
  let user: { id: number; passwordHash: string };

  // Arrange: a registered user, created directly so these tests do not depend on the register endpoint.
  beforeEach(async () => {
    user = await prisma.user.create({ data: { email, passwordHash: await hashPassword(password) } });
  });

  describe('with correct credentials', () => {
    it('returns 200 with a token and a safe user, never the password hash', async () => {
      const response = await request(createApp()).post(LOGIN_URL).send({ email, password });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        token: expect.any(String),
        user: { id: user.id, email },
      });
      expect(response.text).not.toContain(user.passwordHash);
    });

    it('issues a signed HS256 token for this user that expires after the configured time', async () => {
      const response = await request(createApp()).post(LOGIN_URL).send({ email, password });
      expect(response.status).toBe(200);

      const secret = process.env.JWT_SECRET as string;
      const payload = jwt.verify(response.body.token, secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;

      // A JWT subject is always a string, so the numeric id is stored as text.
      expect(payload.sub).toBe(String(user.id));
      // .env.test sets JWT_EXPIRES_IN=1h
      expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(3600);
      // Only the user id and the timestamps: nothing sensitive is stored in the token.
      expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    });
  });

  describe('with invalid credentials', () => {
    it('returns 401 when the password is incorrect', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ email, password: 'WrongPassword123!' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
    });

    it('returns the same 401 response when the email does not exist', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ email: 'unknown@example.com', password });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
    });
  });

  describe('with invalid input', () => {
    it('returns 400 when email is missing', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ password });

      expect(response.status).toBe(400);
    });

    it('returns 400 when email is invalid', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ email: 'not-an-email', password });

      expect(response.status).toBe(400);
    });

    it('returns 400 when password is missing', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ email });

      expect(response.status).toBe(400);
    });

    it('returns 400 when password is empty', async () => {
      const response = await request(createApp())
        .post(LOGIN_URL)
        .send({ email, password: '' });

      expect(response.status).toBe(400);
    });
  });
});