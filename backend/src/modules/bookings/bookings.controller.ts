
import type { Request, Response, NextFunction } from 'express';
import {
  createBooking,
  getUserBookings,
  cancelBooking,
} from './bookings.service';

export async function create(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const booking = await createBooking(req.user!.id, req.body);

    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function list(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const bookings = await getUserBookings(req.user!.id);

    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function cancel(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const bookingId = Number(req.params.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      res.status(400).json({
        error: {
          code: 'INVALID_BOOKING_ID',
          message: 'Booking ID must be a positive integer',
        },
      });
      return;
    }

    const booking = await cancelBooking(req.user!.id, bookingId);

    res.status(200).json({ booking });
  } catch (error) {
    next(error);
  }
}
