import type { Request, Response } from 'express';
import {
  loginUser,
  registerUser,
  type LoginInput,
  type RegisterInput,
} from './auth.service';

export async function register(req: Request, res: Response) {
  const user = await registerUser(req.body as RegisterInput);
  res.status(201).json(user);
}

export async function login(req: Request, res: Response) {
  const result = await loginUser(req.body as LoginInput);
  res.status(200).json(result);
}
