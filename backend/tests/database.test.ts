
import { describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';

describe('test database isolation', () => {
  it('can write a user record', async () => {
    await prisma.user.create({
      data: {
        email: 'leftover@example.com',
        passwordHash: 'test-hash',
      },
    });

    expect(await prisma.user.count()).toBe(1);
  });

  it('starts the next test with an empty users table', async () => {
    expect(await prisma.user.count()).toBe(0);
  });
});
