
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/authorize';
import { validateBody } from '../../middleware/validateBody';
import { create, list, update, remove, addSeats } from './events.controller';
import { createEventSchema, addSeatsSchema } from './events.schemas';
import { bookEvent } from '../bookings/bookings.controller';
import { bookEventSchema } from '../bookings/bookings.schemas';

export const eventsRouter = Router();

// Public route: search upcoming events.
eventsRouter.get('/search', list);

// Public route: list upcoming events.
eventsRouter.get('/', list);

// Logged-in users can book tickets for an event.
eventsRouter.post(
  '/:id/book',
  authenticate,
  validateBody(bookEventSchema),
  bookEvent,
);

// Admin-only route: create an event.
eventsRouter.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  validateBody(createEventSchema),
  create,
);

// Admin-only route: add available seats to an event.
eventsRouter.post(
  '/:id/add-seats',
  authenticate,
  requireRole('ADMIN'),
  validateBody(addSeatsSchema),
  addSeats,
);

// Admin-only route: update an event using PUT.
eventsRouter.put(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  update,
);

// Keep PATCH available for compatibility.
eventsRouter.patch(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  update,
);

// Admin-only route: delete an event.
eventsRouter.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  remove,
);
