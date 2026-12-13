
import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  description: z.string().optional(),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  startsAt: z.iso.datetime({
    error: 'Start date and time must be a valid ISO date',
  }),
  ticketPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Ticket price must be a valid amount')
    .refine((value) => Number(value) >= 0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
});

export const listEventsQuerySchema = z.object({
  search: z.string().trim().min(1, 'Search cannot be empty').optional(),
  category: z.string().trim().min(1, 'Category cannot be empty').optional(),
  from: z.iso.datetime({ error: 'From must be a valid ISO date' }).optional(),
  to: z.iso.datetime({ error: 'To must be a valid ISO date' }).optional(),
  minPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Minimum price must be a valid amount')
    .optional(),
  maxPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Maximum price must be a valid amount')
    .optional(),
}).refine(
  (filters) =>
    !filters.minPrice ||
    !filters.maxPrice ||
    Number(filters.minPrice) <= Number(filters.maxPrice),
  {
    message: 'Minimum price cannot exceed maximum price',
    path: ['minPrice'],
  },
).refine(
  (filters) =>
    !filters.from ||
    !filters.to ||
    new Date(filters.from) <= new Date(filters.to),
  {
    message: 'From date cannot be after to date',
    path: ['from'],
  },
);

  export const updateEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').optional(),
  name: z.string().trim().min(1, 'Event name is required').optional(),
  description: z.string().optional(),
  venue: z.string().trim().min(1, 'Venue is required').optional(),
  category: z.string().trim().min(1, 'Category is required').optional(),
  startsAt: z.iso.datetime({
    error: 'Start date and time must be a valid ISO date',
  }).optional(),
  ticketPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Ticket price must be a valid amount')
    .refine((value) => Number(value) >= 0, 'Ticket price cannot be negative')
    .optional(),
  seatsAvailable: z
    .number()
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative')
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided',
);

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Number of seats must be a whole number')
    .min(1, 'At least one seat must be added'),
});