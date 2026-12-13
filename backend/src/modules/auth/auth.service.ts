import { hashPassword } from '../../lib/password';
import { prisma } from '../../lib/prisma';
import { signToken } from '../../lib/token';
import { AppError } from '../../errors/AppError';
import { verifyPassword } from '../../lib/password';

export type RegisterInput = { email: string; password: string };

// The public shape of a user: deliberately has no passwordHash.
export type RegisteredUser = { id: number; email: string; createdAt: Date };

export async function registerUser({ email, password }: RegisterInput): Promise<RegisteredUser> {
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({ data: { email, passwordHash } });

  // Pick the safe fields explicitly instead of returning the database row.
  return { id: user.id, email: user.email, createdAt: user.createdAt };
}

export type LoginInput = { email: string; password: string };

export type LoginResult = {
  token: string;
  user: { id: number; email: string };
};

export async function loginUser({
  email,
  password,
}: LoginInput): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid email or password',
    );
  }

  return {
    token: signToken(user.id),
    user: {
      id: user.id,
      email: user.email,
    },
  };
}
