# Test Report

Generated locally on 2026-12-12 after final real-time UI & SSE updates.

## Backend (`cd backend && npm run test:coverage`)

```text
Test Files  4 passed (4)
     Tests  36 passed (36)
```

Coverage (`src/**/*.ts`, excluding `server.ts`, `seedRunner.ts`, and `types/**`):

- **Statements / Lines:** 92.32%
- **Branch:** 79.93%
- **Functions:** 98.61%

Covered behaviour:

- **Real-time SSE (`tests/realtime.test.ts` — 2 tests):** JWT protection on `GET /api/events/stream` (`401` unauthenticated) and live Server-Sent Events broadcasts on `create`, `book`, `cancel`, `add-seats`, and `delete`.
- **Auth (`tests/auth.test.ts` — 10 tests):** registration, duplicate email rejection (`409`), invalid payloads (`400`), login (`200` / `401`), `/api/auth/me`, missing/malformed/wrong-scheme JWT rejection (`401`), JWT referencing deleted/nonexistent user (`401`), public registration ignoring client-supplied `role: 'admin'`.
- **Events (`tests/events.test.ts` — 13 tests):** upcoming-only default list (`GET /api/events`), `includePast=true` list for admin console, admin-only create/update/delete/add-seats (`403` for non-admin), unique `eventCode` on create and update (allowing own unchanged code), flexible case-insensitive categories, strict numeric/boolean/ID validation (`400`), search by `name`, `venue`, `category`, inclusive date-only `dateTo`/`endDate`, `dateFrom`/`startDate`, `minPrice`/`maxPrice`, invalid range checks (`400`), and safe deletion of events with cancelled bookings (`204`) while protecting confirmed bookings (`409`).
- **Bookings (`tests/bookings.test.ts` — 11 tests):** atomic booking decreasing `seatsAvailable`, concurrency race-condition stress test proving zero overselling under parallel requests, `totalPrice` snapshot without floating-point drift (`19.99 * 3 = 59.97`), rejection of non-integer/sub-1/string/boolean/over-capacity ticket counts without mutating seats, past-event booking rejection, user-isolated `GET /api/bookings/me`, owner-only cancellation before event start restoring seats, double-cancel prevention, post-start cancellation rejection, and OpenAPI `GET /api/docs` endpoint.

## Frontend (`cd frontend && npm run test:coverage`)

```text
Test Files  11 passed (11)
     Tests  22 passed (22)
```

Covered behaviour:

- `eventStatus.test.ts` (4 tests): `hasStarted`, `canBook`, `canCancel` business rules.
- `EventCard.test.tsx` (3 tests): Book button enabled when upcoming with seats, disabled when sold out or started.
- `BookModal.test.tsx` (3 tests): quantity stepper updates total cleanly, prevents `NaN`, disables confirm on invalid/out-of-bounds quantities, and syncs clicks on the 3D venue seat map preview.
- `MyBookings.test.tsx` (1 test): renders `bookedAt` timestamp and status badges, shows Cancel only on confirmed upcoming bookings, triggers cancellation.
- `Home.test.tsx` (1 test): renders upcoming events, searches with filters, books tickets, clears filters.
- `Admin.test.tsx` (1 test): creates events, adds seats via modal, deletes via confirmation modal.
- `AuthPages.test.tsx` (2 tests): quick demo login and user registration flows.
- `Realtime.test.tsx` (3 tests): real-time SSE inventory sync on Dashboard and open `BookModal`, live deletion removal, and live-clock auto-disabling of `Book` once start time passes.
- `RealtimeHook.test.tsx` (1 test): authenticated SSE stream connection and `Live sync` navbar indicator.
- `ThreeD.test.tsx` (2 tests): 3D flippable QR ticket pass (`TicketPass3D`), floating 3D pass (`HeroTicket3D`), and pointer-tracked `Tilt3D` perspective wrapper.
- `clientUrl.test.ts` (1 test): API URL builder normalization for relative and `VITE_API_URL` deployments.

## Production Builds

- `backend`: `npm run build` (`tsc`) — exited with code 0.
- `frontend`: `npm run build` (`tsc -b && vite build`) — exited with code 0 (`dist/` bundle built cleanly).
