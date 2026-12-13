
import { Prisma } from '../../generated/prisma/client';
import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';

export type CreateEventInput = {
  eventCode: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: number;
};

export async function createEvent(input: CreateEventInput) {
  try {
    return await prisma.event.create({
      data: {
        ...input,
        startsAt: new Date(input.startsAt),
        ticketPrice: new Prisma.Decimal(input.ticketPrice),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'Event code already exists');
    }
    throw error;
  }
}


export type ListEventsFilters = {
  search?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
};

export async function listUpcomingEvents(filters: ListEventsFilters = {}) {
  const where: Prisma.EventWhereInput = {
    startsAt: {
      gt: new Date(),
      ...(filters.from && { gte: new Date(filters.from) }),
      ...(filters.to && { lte: new Date(filters.to) }),
    },
    ...(filters.category && {
      category: filters.category,
    }),
    ...(filters.search && {
      OR: [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { venue: { contains: filters.search, mode: 'insensitive' } },
        { category: { contains: filters.search, mode: 'insensitive' } },
      ],
    }),
    ...(filters.minPrice || filters.maxPrice
      ? {
          ticketPrice: {
            ...(filters.minPrice && {
              gte: new Prisma.Decimal(filters.minPrice),
            }),
            ...(filters.maxPrice && {
              lte: new Prisma.Decimal(filters.maxPrice),
            }),
          },
        }
      : {}),
  };

  return prisma.event.findMany({
    where,
    orderBy: {
      startsAt: 'asc',
    },
    select: {
      id: true,
      eventCode: true,
      name: true,
      description: true,
      venue: true,
      category: true,
      startsAt: true,
      ticketPrice: true,
      seatsAvailable: true,
    },
  });
}

export type UpdateEventInput = {
  name?: string;
  description?: string;
  venue?: string;
  category?: string;
  startsAt?: string;
  ticketPrice?: string;
  seatsAvailable?: number;
};

export async function updateEvent(id: number, input: UpdateEventInput) {
  const data: Prisma.EventUpdateInput = {
    ...input,
    ...(input.startsAt && {
      startsAt: new Date(input.startsAt),
    }),
    ...(input.ticketPrice && {
      ticketPrice: new Prisma.Decimal(input.ticketPrice),
    }),
  };

  try {
    return await prisma.event.update({
      where: { id },
      data,
    });
  } catch (error) {
    if (
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002'
) {
  throw new AppError(409, 'EVENT_CODE_EXISTS', 'Event code already exists');
}
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    throw error;
  }
}


export async function deleteEvent(id: number) {
  try {
    await prisma.event.delete({
      where: { id },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === 'P2025') {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      if (error.code === 'P2003') {
        throw new AppError(
          409,
          'EVENT_HAS_BOOKINGS',
          'This event cannot be deleted because it has existing bookings.',
        );
      }
    }

    throw error;
  }
}


export async function addEventSeats(id: number, seats: number) {
  try {
    return await prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: {
          increment: seats,
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    throw error;
  }
}