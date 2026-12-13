import bcrypt from 'bcryptjs';

// Work factor: each +1 doubles the hashing time. Kept in one place so it is easy to tune.
const BCRYPT_COST = 10;

export function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}