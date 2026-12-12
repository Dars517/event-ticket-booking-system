
import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { authRouter } from './modules/auth/auth.routes';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.use('/api/auth', authRouter);

  // Feature routers will be mounted here, before the fallbacks.

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
