
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/authorize';
import { validateBody } from '../../middleware/validateBody';
import { create, list, update, remove } from './events.controller';
import { createEventSchema, updateEventSchema } from './events.schemas';

export const eventsRouter = Router();

// Public route: anyone can view upcoming events.
eventsRouter.get('/', list);

// Admin-only route: only administrators can create events.
eventsRouter.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  validateBody(createEventSchema),
  create,
);

eventsRouter.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  update,
);

eventsRouter.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  remove,
);