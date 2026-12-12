import type { Request, Response } from 'express';
import { registerUser, type RegisterInput } from './auth.service';

export async function register(req: Request, res: Response) {
  // TEMPORARY cast: nothing validates the body yet. The validation cycle replaces it.
  const user = await registerUser(req.body as RegisterInput);
  res.status(201).json(user);
}