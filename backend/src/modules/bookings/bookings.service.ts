
import { randomUUID } from 'node:crypto';
import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';

export type CreateBookingInput = {
  eventId: number;
  quantity: number;
};

export async function createBooking(
  userId: number,
  input: CreateBookingInput,
) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: input.eventId },
    });

    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    if (event.startsAt <= new Date()) {
      throw new AppError(
        409,
        'EVENT_ALREADY_STARTED',
        'Cannot book an event that has already started',
      );
    }

    if (event.seatsAvailable < input.quantity) {
      throw new AppError(
        409,
        'INSUFFICIENT_SEATS',
        'Not enough seats available',
      );
    }

    // Atomically reserve seats to prevent overbooking.
    const seatUpdate = await tx.event.updateMany({
      where: {
        id: event.id,
        startsAt: { gt: new Date() },
        seatsAvailable: { gte: input.quantity },
      },
      data: {
        seatsAvailable: { decrement: input.quantity },
      },
    });

    if (seatUpdate.count !== 1) {
      throw new AppError(
        409,
        'INSUFFICIENT_SEATS',
        'Not enough seats available',
      );
    }

    const totalPrice = event.ticketPrice.mul(input.quantity);

    const bookingCode = `BK-${randomUUID()
      .replaceAll('-', '')
      .slice(0, 12)
      .toUpperCase()}`;

    return tx.booking.create({
      data: {
        bookingCode,
        userId,
        eventId: event.id,
        quantity: input.quantity,
        totalPrice,
      },
    });
  });
}


export async function getUserBookings(userId: number) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      event: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}


export async function cancelBooking(userId: number, bookingId: number) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
      include: {
        event: true,
      },
    });

    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError(
        409,
        'BOOKING_ALREADY_CANCELLED',
        'Booking has already been cancelled',
      );
    }

    if (booking.event.startsAt <= new Date()) {
      throw new AppError(
        409,
        'EVENT_ALREADY_STARTED',
        'Cannot cancel a booking after the event has started',
      );
    }

    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'BOOKING_ALREADY_CANCELLED',
        'Booking has already been cancelled',
      );
    }

    await tx.event.update({
      where: {
        id: booking.eventId,
      },
      data: {
        seatsAvailable: {
          increment: booking.quantity,
        },
      },
    });

    return tx.booking.findUnique({
      where: {
        id: bookingId,
      },
    });
  });
}
