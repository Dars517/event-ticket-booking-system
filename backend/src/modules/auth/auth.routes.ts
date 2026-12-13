import { Router } from 'express';
import { validateBody } from '../../middleware/validateBody';
import { login, register } from './auth.controller';
import { registerSchema } from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), register);

// Login validation will be added in the next TDD slice.
authRouter.post('/login', login);
