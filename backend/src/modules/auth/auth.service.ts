import { hashPassword } from '../../lib/password';
import { prisma } from '../../lib/prisma';

export type RegisterInput = { email: string; password: string };

// The public shape of a user: deliberately has no passwordHash.
export type RegisteredUser = { id: number; email: string; createdAt: Date };

export async function registerUser({ email, password }: RegisterInput): Promise<RegisteredUser> {
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({ data: { email, passwordHash } });

  // Pick the safe fields explicitly instead of returning the database row.
  return { id: user.id, email: user.email, createdAt: user.createdAt };
}