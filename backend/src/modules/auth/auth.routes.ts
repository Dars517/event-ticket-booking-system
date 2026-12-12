import { Router } from 'express';
import { validateBody } from '../../middleware/validateBody';
import { register } from './auth.controller';
import { registerSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), register);