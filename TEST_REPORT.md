# Test report

Generated locally on 2026-12-12.

## Backend (`cd backend && npm test`)

```
Test Files  3 passed (3)
     Tests  21 passed (21)
```

Coverage (`npm run test:coverage`): **89.89% statements / 100% functions** on `src/**/*.ts` (excluding `server.ts` and `seedRunner.ts`).

Covered behaviour:

- Register, login, JWT on protected routes
- Admin-only create/update/delete/add-seats
- Unique event codes
- Upcoming-only event list
- Search by name, venue, category, date range, price range
- Booking decreases seats; invalid ticket counts leave seats unchanged
- Past events cannot be booked
- Cancel restores seats, cannot cancel twice, cannot cancel another user’s booking

## Frontend (`cd frontend && npm test`)

```
Test Files  2 passed (2)
     Tests  7 passed (7)
```

- Book button disabled when sold out or the event has started
- Cancel allowed only for confirmed bookings before start
