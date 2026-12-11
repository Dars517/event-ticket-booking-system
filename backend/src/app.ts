
import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';

export function createApp() {
  const app = express();

  app.use(express.json());

  // Feature routers will be mounted here, before the fallbacks.

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
