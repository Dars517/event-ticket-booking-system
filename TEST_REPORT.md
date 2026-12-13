# Test Report â€” Event Ticket Booking System

**Assessment:** Incubyte Software Craftsperson Apprenticeship  
**Date:** 13 December 2026

## 1. Automated Backend Tests

The backend automated test suite was executed using Vitest.

| Check | Result |
|---|---|
| Test files passed | 8 / 8 |
| Tests passed | 51 / 51 |
| Failed tests | 0 |
| TypeScript typecheck | Passed |

Commands executed:

```bash
npm test
npm run typecheck
```

Both commands completed successfully.

## 2. Manual Functional Verification

The following application workflows were tested manually through the frontend:

| Feature | Verification | Result |
|---|---|---|
| User registration | Registered a normal user account | Passed |
| User login | Logged in with registered credentials | Passed |
| Event listing | Viewed available upcoming events | Passed |
| Event search and filters | Searched and filtered events | Passed |
| Ticket booking | Booked two tickets | Passed |
| Seat availability | Available seats decreased after booking | Passed |
| My Bookings | Displayed booking details and booking code | Passed |
| Booking cancellation | Cancelled a confirmed booking | Passed |
| Seat restoration | Available seats were restored after cancellation | Passed |
| Duplicate cancellation | Repeated cancellation was prevented | Passed |
| Admin event creation | Created an event | Passed |
| Admin event update | Updated an existing event | Passed |
| Admin seat management | Added seats to an event | Passed |
| Admin event deletion | Deleted an event without bookings | Passed |
| Event deletion protection | Deletion of an event with existing bookings was rejected with a friendly error | Passed |

## 3. Frontend Verification

The frontend was started using Vite and the main user and administrator workflows were manually exercised in the browser.

A separate automated frontend test suite was not run for this submission.

## 4. Database Verification

PostgreSQL was used as the persistent database through Prisma ORM.

The booking workflow was manually verified to reduce available seats when tickets were booked and restore them when a booking was cancelled.

Database migrations are maintained in `backend/prisma/migrations/`.

## 5. Known Limitations and Further Improvements

- Frontend automated test coverage can be added.
- Additional edge-case tests and UI accessibility improvements can be added.
- Production deployment and end-to-end browser automation can be added as future improvements.

## 6. Overall Result

The backend automated test suite passed all 51 tests across 8 test files, and TypeScript type checking completed successfully.

The principal user and administrator workflows were also manually verified through the running application.

This report distinguishes automated test results from manual functional checks.
