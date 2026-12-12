# EventHub — Event Ticket Booking System

Full-stack TDD kata for the Incubyte Event Ticket Booking System assessment.

Users can register, browse upcoming events, search and filter, book tickets, and cancel their own bookings. Admins can create, update, and delete events, and add extra seats. The API is token-protected with JWT. Event data lives in a **SQLite** file (not an in-memory store).

## Stack

- **Backend:** Node.js, TypeScript, Express, SQLite (`better-sqlite3`), JWT, bcrypt, Vitest + Supertest
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Testing Library

## Setup and run locally

You need Node.js 20+ (or 22).

```bash
cd Incubyte
npm run install:all
```

### Backend

```bash
cd backend
copy .env.example .env   # Windows; on macOS/Linux: cp .env.example .env
npm run seed             # optional; the API also seeds on first start
npm run dev
```

API: `http://localhost:5000`

Demo accounts (created by seed):

| Role  | Email                 | Password   |
| ----- | --------------------- | ---------- |
| Admin | `admin@eventhub.com`  | `Admin@123` |
| Guest | `guest@eventhub.com`  | `Guest@123` |

### Frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

UI: `http://localhost:5173` (Vite proxies `/api` to the backend).

### Tests

From the repo root:

```bash
npm test
npm run test:coverage
```

A sample run is recorded in `TEST_REPORT.md`.

## API

All event and booking routes require `Authorization: Bearer <token>`. Admin-only routes are marked.

| Method | Path | Notes |
| ------ | ---- | ----- |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/events` | Upcoming events |
| GET | `/api/events/search` | Query: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | Event by id |
| POST | `/api/events` | Admin — create |
| PUT | `/api/events/:id` | Admin — update |
| DELETE | `/api/events/:id` | Admin — delete (blocked if confirmed bookings exist) |
| POST | `/api/events/:id/book` | Body `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin — body `{ "seats": 50 }` |
| GET | `/api/bookings/me` | Current user’s bookings |
| POST | `/api/bookings/:id/cancel` | Owner only, before the event starts |

### Business rules

- Event codes are unique.
- Ticket count must be an integer ≥ 1 and ≤ seats available; invalid requests do not change inventory.
- Past events cannot be booked.
- A booking stores user, event, ticket count, total price (price at booking time × tickets), timestamp, and status (`confirmed` / `cancelled`).
- Only the owner can cancel, only before the event starts, and only once. Cancellation returns seats to the event.

## Project layout

```
backend/src/     Express app, services, SQLite schema
backend/tests/   API tests (auth, events, bookings)
frontend/src/    React SPA
frontend/tests/  UI rule and EventCard tests
prompts/         AI chat history for this assessment
```

## Screenshots

After you run the app, capture:

1. Login / register
2. Upcoming events dashboard with search
3. Book-tickets dialog
4. My Bookings (cancel)
5. Admin create/update/delete/add-seats

Place images in `docs/screenshots/` if you add them later. A live session can also be recorded from `http://localhost:5173`.

## My AI Usage

### Tools

- **Cursor Grok 4.6 (Grok Build)** — primary coding assistant in this repository. Used to read the assessment PDF, design the API and SQLite schema, write Vitest tests, implement Express services/routes, build the React + Tailwind SPA, and run the test suites.

### How it was used

- Turned the kata PDF into a concrete stack (Express + SQLite + React/Tailwind) that matches the required endpoints and business rules.
- Generated failing-then-passing API tests around auth, unique event codes, ticket validation, past-event booking, and cancellation.
- Drafted repository/service/router layers and the admin/user UI (search, book modal, my bookings, admin console).
- Debugged TypeScript, SQLite, and Vitest issues from command output rather than guessing.

I reviewed generated code, kept booking logic in transactions, and aligned names and errors with the spec instead of accepting the first draft blindly.

### Reflection

AI sped up boilerplate (Express wiring, Tailwind layout, test helpers) so more time went into the rules that matter: unique codes, integer ticket counts, seat restoration, and JWT roles. The risk is over-generation; I treated the PDF as the source of truth and used tests to lock those rules. I would still write the booking transaction and uniqueness checks myself first in a similar kata, then let the assistant fill routes and UI around that core.

## License

Prepared as an assessment submission, not as a production service.
