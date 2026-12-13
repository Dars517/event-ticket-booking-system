import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/lib/token';

describe('POST /api/bookings', () => {
  it('allows a logged-in user to book tickets and reduces available seats', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'booking-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-BOOK-001',
        name: 'Music Concert',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventId: event.id,
        quantity: 2,
      });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 2,
      status: 'CONFIRMED',
    });

    expect(response.body.booking.totalPrice).toBe('1000');

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(98);

    const savedBooking = await prisma.booking.findUnique({
      where: { id: response.body.booking.id },
    });

    expect(savedBooking).not.toBeNull();
  });
});


describe('GET /api/bookings', () => {
  it('returns only bookings belonging to the logged-in user', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'my-bookings-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const anotherUser = await prisma.user.create({
      data: {
        email: 'another-bookings-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-MY-BOOKINGS-001',
        name: 'Tech Conference',
        venue: 'Pune Convention Centre',
        category: 'technology',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '750.00',
        seatsAvailable: 50,
      },
    });

    await prisma.booking.createMany({
      data: [
        {
          bookingCode: 'BK-MY-BOOKINGS-001',
          userId: user.id,
          eventId: event.id,
          quantity: 2,
          totalPrice: '1500.00',
        },
        {
          bookingCode: 'BK-MY-BOOKINGS-002',
          userId: anotherUser.id,
          eventId: event.id,
          quantity: 1,
          totalPrice: '750.00',
        },
      ],
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .get('/api/bookings')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].userId).toBe(user.id);
    expect(response.body.bookings[0].bookingCode).toBe(
      'BK-MY-BOOKINGS-001',
    );
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only bookings belonging to the logged-in user', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'my-bookings-endpoint@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-ME-001',
        name: 'Java Conference',
        venue: 'Pune',
        category: 'technology',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 20,
      },
    });

    await prisma.booking.create({
      data: {
        bookingCode: 'BK-ME-001',
        userId: user.id,
        eventId: event.id,
        quantity: 2,
        totalPrice: '1000.00',
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].userId).toBe(user.id);
    expect(response.body.bookings[0].bookingCode).toBe('BK-ME-001');
  });

  it('rejects requests without authentication', async () => {
    const response = await request(createApp()).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and restores the available seats', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'cancel-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-CANCEL-001',
        name: 'Developer Meetup',
        venue: 'Pune',
        category: 'technology',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '300.00',
        seatsAvailable: 8,
      },
    });

    const booking = await prisma.booking.create({
      data: {
        bookingCode: 'BK-CANCEL-001',
        userId: user.id,
        eventId: event.id,
        quantity: 2,
        totalPrice: '600.00',
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('CANCELLED');

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(10);
  });
});


describe('POST /api/events/:id/book', () => {
  it('allows a logged-in user to book tickets using the event endpoint', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'event-booking-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-EVENT-BOOK-001',
        name: 'Technology Conference',
        venue: 'Pune Convention Centre',
        category: 'technology',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '600.00',
        seatsAvailable: 20,
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 2,
      status: 'CONFIRMED',
    });
    expect(response.body.booking.totalPrice).toBe('1200');

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(18);
  });
});
