
import type { Request, Response } from 'express';
import { ValidationError } from '../../errors/AppError';
import {
  createEvent,
  listUpcomingEvents,
  updateEvent,
  deleteEvent,
  addEventSeats,
  type CreateEventInput,
  type ListEventsFilters,
  type UpdateEventInput,
} from './events.service';
import {
  listEventsQuerySchema,
  updateEventSchema,
  addSeatsSchema,
} from './events.schemas';
export async function create(req: Request, res: Response) {
  const event = await createEvent(req.body as CreateEventInput);
  res.status(201).json({ event });
}

export async function list(req: Request, res: Response) {
  const result = listEventsQuerySchema.safeParse(req.query);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    throw new ValidationError(details);
  }

  const events = await listUpcomingEvents(
    result.data as ListEventsFilters,
  );

  res.status(200).json({ events });
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError([
      {
        field: 'id',
        message: 'Event ID must be a positive integer',
      },
    ]);
  }

  const result = updateEventSchema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    throw new ValidationError(details);
  }

  const event = await updateEvent(
    id,
    result.data as UpdateEventInput,
  );

  res.status(200).json({ event });
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError([
      {
        field: 'id',
        message: 'Event ID must be a positive integer',
      },
    ]);
  }

  await deleteEvent(id);

  res.status(200).json({
    message: 'Event deleted successfully',
  });
}

export async function addSeats(req: Request, res: Response) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError([
      {
        field: 'id',
        message: 'Event ID must be a positive integer',
      },
    ]);
  }

  const result = addSeatsSchema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    throw new ValidationError(details);
  }

  const event = await addEventSeats(id, result.data.seats);

  res.status(200).json({ event });
}