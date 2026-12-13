
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validateBody';
import { createBookingSchema } from './bookings.schemas';
import { create, list, cancel } from './bookings.controller';

export const bookingsRouter = Router();

// Required assessment endpoint: get the logged-in user's bookings.
bookingsRouter.get('/me', authenticate, list);

// Keep the existing endpoint as a compatibility route.
bookingsRouter.get('/', authenticate, list);

bookingsRouter.post(
  '/',
  authenticate,
  validateBody(createBookingSchema),
  create,
);

bookingsRouter.post('/:id/cancel', authenticate, cancel);
