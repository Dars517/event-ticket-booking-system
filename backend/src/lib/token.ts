
import jwt, { type SignOptions } from 'jsonwebtoken';

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function signToken(userId: number): string {
  return jwt.sign({}, requiredEnv('JWT_SECRET'), {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: requiredEnv('JWT_EXPIRES_IN') as SignOptions['expiresIn'],
  });
}
