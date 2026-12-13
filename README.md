# Event Ticket Booking System

A full-stack Event Ticket Booking System developed as part of the **Incubyte Software Craftsperson Apprenticeship assessment**.

The application allows users to discover upcoming events, search and filter events, book tickets, view their bookings, and cancel bookings. Administrators can manage events and available seats.

## Features

### Authentication and Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control for users and administrators.

### Event Management
- View upcoming events.
- Search events by name and venue.
- Filter events by category, date, and ticket price.
- Admin can create, update, and delete events.
- Admin can add seats to existing events.
- Unique event codes.

### Ticket Booking
- Book multiple tickets for an event.
- Validate ticket quantity and seat availability.
- Automatically reduce available seats after booking.
- Generate a unique booking code.
- Calculate and store the total booking price.
- View personal booking history.
- Cancel confirmed bookings before the event starts.
- Restore available seats after cancellation.
- Prevent repeated cancellation and deletion of events with existing bookings.

## Technology Stack

**Backend**
- Node.js
- TypeScript
- Express 5
- PostgreSQL
- Prisma ORM
- JWT
- bcryptjs
- Zod

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS

**Testing**
- Vitest
- Supertest

## Project Structure

```text
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── modules/
│   │   ├── middleware/
│   │   ├── lib/
│   │   └── server.ts
│   ├── tests/
│   ├── .env.example
│   ├── prisma7.config.ts
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── prompts/
├── screenshots/
├── README.md
└── TEST_REPORT.md
```

## Prerequisites

Install the following before running the application:

- Node.js and npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Dars517/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and configure your local PostgreSQL credentials.

The development database URL should point to a PostgreSQL database named `event_booking`.

Example environment configuration:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_booking"
PORT=3000
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=1h
```

Replace the example password and JWT secret with your own values. Do not commit `.env` files.

Create the development database in PostgreSQL if it does not already exist:

```sql
CREATE DATABASE event_booking;
```

Apply the database migrations from the backend directory:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

### 3. Start the backend

From the `backend` directory:

```bash
npm run dev
```

The backend API runs at:

`http://localhost:3000`

### 4. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, normally:

`http://localhost:5173`

The frontend development server proxies `/api` requests to the backend.

## Administrator Setup

Newly registered accounts receive the `USER` role by default.

To grant administrator access to an account, execute the following SQL against the development database after registering that account:

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = 'admin@example.com';
```

Replace the email with the registered administrator's email address.

Log out and log in again after changing the role so that the new login token reflects the updated permissions.

Administrator endpoints are protected by backend role authorization.

## API Overview

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Log in |
| GET | `/events` | List upcoming events |
| GET | `/events/search` | Search and filter events |
| POST | `/events` | Create an event (Admin) |
| PUT | `/events/:id` | Update an event (Admin) |
| DELETE | `/events/:id` | Delete an event (Admin) |
| POST | `/events/:id/add-seats` | Add available seats (Admin) |
| POST | `/events/:id/book` | Book tickets |
| GET | `/bookings/me` | View personal bookings |
| POST | `/bookings/:id/cancel` | Cancel a booking |

Protected endpoints require a valid JWT access token.

## Running Tests

From the backend directory:

Run the automated test suite:

```bash
npm test
```

Run TypeScript type checking:

```bash
npm run typecheck
```

From the frontend directory, create a production build:

```bash
npm run build
```

The backend tests use a separate PostgreSQL test database. Configure `.env.test` with a database named `event_booking_test` before running the test suite. Never point the test environment at production or important development data.

## Screenshots

Application screenshots are available in the [`screenshots/`](screenshots/) directory.

## Test Documentation

See [TEST_REPORT.md](TEST_REPORT.md) for automated test results and manual verification details.

## My AI Usage

AI tools were used as development assistants during this assessment.

**Tools used:**
- ChatGPT
- Claude

**How AI was used:**
- Breaking down the assessment requirements into manageable development tasks.
- Discussing backend and frontend architecture.
- Understanding errors and debugging implementation issues.
- Reviewing code and suggesting improvements.
- Helping prepare test cases and project documentation.

**Reflection:**

AI suggestions were treated as assistance rather than automatically accepted solutions. Suggested code and changes were reviewed, executed, and tested locally. Errors discovered during implementation were investigated and corrected based on actual application behavior.

The development, integration, testing, and verification of the application were carried out iteratively.

Relevant AI conversation records are provided in the `prompts/` directory.

## Author

Developed for the Incubyte Software Craftsperson Apprenticeship assessment.

GitHub: [Dars517](https://github.com/Dars517)
