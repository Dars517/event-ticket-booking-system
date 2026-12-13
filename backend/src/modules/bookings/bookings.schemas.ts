
import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.number().int().positive('Event ID must be positive'),
  quantity: z
    .number()
    .int('Ticket quantity must be a whole number')
    .min(1, 'At least one ticket must be booked'),
});

export const bookEventSchema = z.object({
  tickets: z
    .number()
    .int('Ticket count must be a whole number')
    .min(1, 'At least one ticket must be booked'),
});
