# Test Report

Generated locally on 2026-12-12 after final edits.

## Backend (`cd backend && npm run test:coverage`)

```text
Test Files  3 passed (3)
     Tests  32 passed (32)
```

Coverage (`src/**/*.ts`, excluding `server.ts`, `seedRunner.ts`, and `types/**`):

- **Statements / Lines:** 91.68%
- **Branch:** 78.77%
- **Functions:** 100.00%

Covered behaviour:

- **Auth (`tests/auth.test.ts` — 10 tests):** registration, duplicate email rejection (`409`), invalid payloads (`400`), login (`200` / `401`), `/api/auth/me`, missing/malformed/wrong-scheme JWT rejection (`401`), JWT referencing deleted/nonexistent user (`401`), public registration ignoring client-supplied `role: 'admin'`.
- **Events (`tests/events.test.ts` — 13 tests):** upcoming-only default list (`GET /api/events`), `includePast=true` list for admin console, admin-only create/update/delete/add-seats (`403` for non-admin), unique `eventCode` on create and update (allowing own unchanged code), flexible case-insensitive categories (e.g., `concert`, `conference`, `sports`, `theatre`, `workshop`), strict numeric/boolean/ID validation (`400`), search by `name`, `venue`, `category`, inclusive date-only `dateTo`/`endDate`, `dateFrom`/`startDate`, `minPrice`/`maxPrice`, invalid range checks (`400`), and safe deletion of events with cancelled bookings (`204`) while protecting confirmed bookings (`409`).
- **Bookings (`tests/bookings.test.ts` — 9 tests):** atomic booking decreasing `seatsAvailable`, `totalPrice` snapshot without floating-point drift (`19.99 * 3 = 59.97`), rejection of non-integer/sub-1/string/boolean/over-capacity ticket counts without mutating seats, past-event booking rejection, user-isolated `GET /api/bookings/me`, owner-only cancellation before event start restoring seats, double-cancel prevention, and post-start cancellation rejection.

## Frontend (`cd frontend && npm run test:coverage`)

```text
Test Files  7 passed (7)
     Tests  14 passed (14)
```

Coverage (`src/**/*.{ts,tsx}`, excluding `main.tsx` and `vite-env.d.ts`):

- **Statements / Lines:** 83.30%
- **Branch:** 74.66%
- **Functions:** 57.44%

Covered behaviour:

- `eventStatus.test.ts` (4 tests): `hasStarted`, `canBook`, `canCancel` business rules.
- `EventCard.test.tsx` (3 tests): Book button enabled when upcoming with seats, disabled when sold out or started.
- `BookModal.test.tsx` (2 tests): quantity stepper updates total cleanly, prevents `NaN`, disables confirm on invalid/out-of-bounds quantities.
- `MyBookings.test.tsx` (1 test): renders `bookedAt` timestamp and status badges, shows Cancel only on confirmed upcoming bookings, triggers cancellation.
- `Home.test.tsx` (1 test): renders upcoming events, searches with filters, books tickets, clears filters.
- `Admin.test.tsx` (1 test): creates events, adds seats via modal, deletes via confirmation modal.
- `AuthPages.test.tsx` (2 tests): quick demo login and user registration flows.

## Production Builds & End-to-End Smoke Verification

- `backend`: `npm run build` (`tsc`) — exited with code 0.
- `frontend`: `npm run build` (`tsc -b && vite build`) — exited with code 0 (`dist/` bundle built cleanly).
- Live full-stack E2E smoke script verified SPA serving, `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/events`, `/api/events/search`, `/api/events/:id/book`, `/api/bookings/:id/cancel`, and `DELETE /api/events/:id` against file-backed SQLite.
