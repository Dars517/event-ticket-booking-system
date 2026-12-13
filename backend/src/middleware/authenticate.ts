
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError';
import { prisma } from '../lib/prisma';

export type AuthenticatedUser = {
  id: number;
  email: string;
  role: 'USER' | 'ADMIN';
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Authentication token is required',
    );
  }

  const token = authorization.slice('Bearer '.length).trim();

  if (!token) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Authentication token is required',
    );
  }

  let payload: string | jwt.JwtPayload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET!, {
      algorithms: ['HS256'],
    });
  } catch {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Invalid or expired authentication token',
    );
  }

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    !/^[1-9]\d*$/.test(payload.sub)
  ) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Invalid authentication token',
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  if (!user) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'User associated with this token no longer exists',
    );
  }

  req.user = user;
  next();
}
