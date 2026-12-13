import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/lib/token';

describe('POST /api/events', () => {
  it('allows an admin to create an event', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'event-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const response = await request(createApp())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventCode: 'EVT-001',
        name: 'Test Concert',
        description: 'A test concert event',
        venue: 'Pune Arena',
        category: 'concert',
        startsAt: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000,
        ).toISOString(),
        ticketPrice: '499.00',
        seatsAvailable: 100,
      });

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: 'EVT-001',
      name: 'Test Concert',
      venue: 'Pune Arena',
      category: 'concert',
      seatsAvailable: 100,
    });
  });

  it('rejects requests without an authentication token', async () => {
    const response = await request(createApp())
      .post('/api/events')
      .send({});

    expect(response.status).toBe(401);
  });

  it('rejects a regular user trying to create an event', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'regular-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(403);
  });

  it('rejects invalid event data without saving an event', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'validation-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const response = await request(createApp())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventCode: '',
        name: '',
        venue: '',
        category: '',
        startsAt: 'not-a-date',
        ticketPrice: '-100',
        seatsAvailable: 1.5,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.count()).toBe(0);
  });

});


describe('GET /api/events', () => {
  it('returns upcoming events without requiring authentication', async () => {
    await prisma.event.create({
      data: {
        eventCode: 'EVT-UPCOMING',
        name: 'Upcoming Concert',
        venue: 'Pune Arena',
        category: 'concert',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '499.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp()).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0]).toMatchObject({
      eventCode: 'EVT-UPCOMING',
      name: 'Upcoming Concert',
      venue: 'Pune Arena',
      category: 'concert',
      seatsAvailable: 100,
    });
    expect(response.body.events[0]).not.toHaveProperty('createdAt');
  });

  it('does not return events that have already started', async () => {
    await prisma.event.create({
      data: {
        eventCode: 'EVT-PAST',
        name: 'Past Concert',
        venue: 'Pune Arena',
        category: 'concert',
        startsAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        ticketPrice: '499.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp()).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(0);
  });

  it('searches event name, venue and category', async () => {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'EVT-MUSIC',
          name: 'Rock Night',
          venue: 'Pune Arena',
          category: 'music',
          startsAt: new Date(Date.now() + 5 * 86400000),
          ticketPrice: '500.00',
          seatsAvailable: 100,
        },
        {
          eventCode: 'EVT-SPORT',
          name: 'Football Final',
          venue: 'Mumbai Stadium',
          category: 'sports',
          startsAt: new Date(Date.now() + 6 * 86400000),
          ticketPrice: '800.00',
          seatsAvailable: 200,
        },
      ],
    });

    const response = await request(createApp())
      .get('/api/events?search=pune');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('EVT-MUSIC');
  });

  it('filters events by category and ticket price range', async () => {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'EVT-LOW',
          name: 'Music Night',
          venue: 'Pune Arena',
          category: 'music',
          startsAt: new Date(Date.now() + 5 * 86400000),
          ticketPrice: '300.00',
          seatsAvailable: 100,
        },
        {
          eventCode: 'EVT-HIGH',
          name: 'Music Festival',
          venue: 'Pune Ground',
          category: 'music',
          startsAt: new Date(Date.now() + 6 * 86400000),
          ticketPrice: '1500.00',
          seatsAvailable: 200,
        },
        {
          eventCode: 'EVT-OTHER',
          name: 'Football Final',
          venue: 'Mumbai Stadium',
          category: 'sports',
          startsAt: new Date(Date.now() + 7 * 86400000),
          ticketPrice: '500.00',
          seatsAvailable: 150,
        },
      ],
    });

    const response = await request(createApp())
      .get('/api/events?category=music&minPrice=200&maxPrice=1000');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('EVT-LOW');
  });
  
  it('filters events by date range', async () => {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'EVT-DATE-1',
          name: 'First Event',
          venue: 'Pune Arena',
          category: 'music',
          startsAt: new Date('2027-01-10T18:00:00.000Z'),
          ticketPrice: '500.00',
          seatsAvailable: 100,
        },
        {
          eventCode: 'EVT-DATE-2',
          name: 'Second Event',
          venue: 'Pune Arena',
          category: 'music',
          startsAt: new Date('2027-02-10T18:00:00.000Z'),
          ticketPrice: '500.00',
          seatsAvailable: 100,
        },
      ],
    });

    const response = await request(createApp())
      .get(
        '/api/events?from=2027-01-01T00:00:00.000Z&to=2027-01-31T23:59:59.999Z',
      );

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('EVT-DATE-1');
  });

  it('rejects an invalid date filter', async () => {
    const response = await request(createApp())
      .get('/api/events?from=not-a-date');

    expect(response.status).toBe(400);
  });

  it('rejects a minimum price greater than maximum price', async () => {
    const response = await request(createApp())
      .get('/api/events?minPrice=1000&maxPrice=100');

    expect(response.status).toBe(400);
  });

  it('rejects a start date later than the end date', async () => {
    const response = await request(createApp())
      .get(
        '/api/events?from=2027-02-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z',
      );

    expect(response.status).toBe(400);
  });

});
describe('PATCH /api/events/:id', () => {
  it('allows an admin to update an event', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'update-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-UPDATE',
        name: 'Original Concert',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .patch(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Updated Concert',
        venue: 'Mumbai Stadium',
        ticketPrice: '750.00',
      });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      name: 'Updated Concert',
      venue: 'Mumbai Stadium',
      category: 'music',
      seatsAvailable: 100,
    });

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.name).toBe('Updated Concert');
    expect(updatedEvent?.venue).toBe('Mumbai Stadium');
    expect(updatedEvent?.ticketPrice.toString()).toBe('750');
  });
});

describe('DELETE /api/events/:id', () => {
  it('allows an admin to delete an event', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'delete-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-DELETE',
        name: 'Event to Delete',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Event deleted successfully');

    const deletedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(deletedEvent).toBeNull();
  });
});


describe('GET /api/events/search', () => {
  it('searches upcoming events using the required search endpoint', async () => {
    await prisma.event.create({
      data: {
        eventCode: 'EVT-SEARCH-ROUTE',
        name: 'Rock Music Night',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .get('/api/events/search?search=Rock');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe('EVT-SEARCH-ROUTE');
  });
});


describe('PUT /api/events/:id', () => {
  it('allows an admin to update an event using PUT', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'put-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-PUT',
        name: 'Original Event',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Using PUT' });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe('Updated Using PUT');
  });

  it('allows an admin to update an event code', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'update-code-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-OLD-CODE',
        name: 'Event Code Update Test',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ eventCode: 'EVT-NEW-CODE' });

    expect(response.status).toBe(200);
    expect(response.body.event.eventCode).toBe('EVT-NEW-CODE');

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.eventCode).toBe('EVT-NEW-CODE');
  });

  it('rejects updating an event to an event code that already exists', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'duplicate-code-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const token = signToken(admin.id);

    const firstEvent = await prisma.event.create({
      data: {
        eventCode: 'EVT-EXISTING-CODE',
        name: 'First Event',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 100,
      },
    });

    const secondEvent = await prisma.event.create({
      data: {
        eventCode: 'EVT-SECOND-CODE',
        name: 'Second Event',
        venue: 'Mumbai Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 8 * 86400000),
        ticketPrice: '600.00',
        seatsAvailable: 100,
      },
    });

    const response = await request(createApp())
      .put(`/api/events/${secondEvent.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ eventCode: firstEvent.eventCode });

    expect(response.status).toBe(409);

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: secondEvent.id },
    });

    expect(unchangedEvent?.eventCode).toBe('EVT-SECOND-CODE');
  });
});



describe('POST /api/events/:id/add-seats', () => {
  it('allows an admin to add seats to an event', async () => {
    const admin = await prisma.user.create({
      data: {
        email: 'add-seats-admin@example.com',
        passwordHash: 'test-hash',
        role: 'ADMIN',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-ADD-SEATS',
        name: 'Music Festival',
        venue: 'Pune Arena',
        category: 'music',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '500.00',
        seatsAvailable: 20,
      },
    });

    const token = signToken(admin.id);

    const response = await request(createApp())
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(70);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(70);
  });

  it('rejects a regular user trying to add seats', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'add-seats-user@example.com',
        passwordHash: 'test-hash',
        role: 'USER',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-ADD-SEATS-USER',
        name: 'Tech Conference',
        venue: 'Pune Convention Centre',
        category: 'technology',
        startsAt: new Date(Date.now() + 7 * 86400000),
        ticketPrice: '750.00',
        seatsAvailable: 20,
      },
    });

    const token = signToken(user.id);

    const response = await request(createApp())
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.seatsAvailable).toBe(20);
  });
});
