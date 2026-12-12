# EventHub — Event Ticket Booking System

Full-stack TDD kata for the **Event Ticket Booking System** assessment.

Users can register, log in, browse upcoming events, search and filter by name, venue, category, date range, or price range, book tickets with real-time seat inventory updates, and cancel their own reservations before an event starts. Admin users can create, update, and delete events, and add additional seats. All protected endpoints use JWT authentication, and all data is persisted in a **file-backed SQLite database** (never an in-memory store).

## Tech Stack

- **Backend:** Node.js, TypeScript, Express, SQLite (`better-sqlite3`), `bcryptjs`, `jsonwebtoken`, Vitest + Supertest
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Vitest + React Testing Library

## Setup and Run Locally

Prerequisites: **Node.js 20+** (tested on Node.js 24.15.0 / npm 11.12.1).

```bash
cd d:\Incubyte
npm run install:all
```

### 1. Backend

```bash
cd backend
copy .env.example .env   # Windows; on macOS/Linux: cp .env.example .env
npm run seed             # optional; server also seeds on initial empty database
npm run dev
```

- API server runs on `http://localhost:5000` (health check: `GET /api/health`).
- SQLite database file is stored at `backend/data/event_booking.db`.

Seeded demo accounts:

| Role  | Email                | Password    |
| ----- | -------------------- | ----------- |
| Admin | `admin@eventhub.com` | `Admin@123` |
| Guest | `guest@eventhub.com` | `Guest@123` |

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

- UI runs on `http://localhost:5173` (Vite proxies `/api/*` requests to `http://localhost:5000`).

### 3. Tests & Builds

From the repository root:

```bash
npm test            # runs all 36 backend tests and 22 frontend tests
npm run test:coverage
npm run build       # compiles backend TypeScript and builds frontend Vite bundle
```

Detailed results are recorded in [TEST_REPORT.md](TEST_REPORT.md).

## Deployment (GitHub Actions, GitHub Pages, Render & Vercel)

1. **GitHub Actions CI (`.github/workflows/ci.yml`):** Automatically runs all backend and frontend tests and production builds on every push/PR to `main`.
2. **Full-Stack Single-Service Deployment (`render.yaml`):**
   - Connect `keshavagr025/Incubyte` on **Render** using the included `render.yaml` Blueprint (`SERVE_FRONTEND=true` serves both the API and built React SPA from a single URL).
3. **GitHub Pages Frontend Deployment (`.github/workflows/deploy-pages.yml`):**
   - On GitHub: **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
   - Optionally add a Repository Variable `VITE_API_URL` (pointing to your Render/Railway backend URL) under **Settings -> Secrets and variables -> Actions -> Variables**, then push to `main` or trigger the workflow.
4. **Vercel Frontend Deployment (`frontend/vercel.json`):**
   - Import the repo with Root Directory `frontend` and set `VITE_API_URL` to your deployed backend URL.

## API Endpoints

All `/api/events*` and `/api/bookings*` endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access | Notes |
| ------ | ---- | ------ | ----- |
| `GET` | `/api/health` | Public | API health status |
| `GET` | `/api/docs` | Public | OpenAPI 3.0 JSON specification |
| `POST` | `/api/auth/register` | Public | Register user (`role` always `'user'`), returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Authenticate user, returns `{ user, token }` |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user |
| `GET` | `/api/events` | Authenticated | Upcoming events (`?includePast=true` returns all events) |
| `GET` | `/api/events/stream` | Authenticated | Server-Sent Events (SSE) real-time stream for event & seat updates |
| `GET` | `/api/events/search` | Authenticated | Query: `name`, `venue`, `category`, `dateFrom`/`startDate`, `dateTo`/`endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Authenticated | Event details by ID |
| `POST` | `/api/events` | Admin only | Create event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin only | Delete event (blocked with `409` if confirmed bookings exist; cleans cancelled bookings) |
| `POST` | `/api/events/:id/book` | Authenticated | Body `{ "tickets": 2 }` — atomic transaction decreases `seatsAvailable` |
| `POST` | `/api/events/:id/add-seats` | Admin only | Body `{ "seats": 50 }` — increases `seatsAvailable` |
| `GET` | `/api/bookings/me` | Authenticated | Logged-in user's bookings with event metadata and `bookedAt` |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancels before event start and atomically restores seats |

### Enforced Business Rules

- **Unique event code:** Case-insensitive uniqueness enforced at both service and SQLite schema layers across create and update.
- **Ticket count validation:** Strictly requires a whole integer `>= 1` and `<= seatsAvailable` inside an immediate SQLite transaction (`WHERE id = ? AND seats_available >= ?`); invalid requests never change seat counts.
- **No past events:** Past or already-started events cannot be booked (`400`) and have their `Book` button disabled in the UI.
- **Booking record snapshot:** Stores `userId`, `eventId`, `tickets`, `totalPrice` (price at time of booking × tickets, rounded to 2 decimal places), `bookedAt`, `cancelledAt`, and `status` (`confirmed` / `cancelled`).
- **Cancellation rules:** Only the user who created the booking can cancel it (`403` otherwise), only before the event starts (`400` after start), and only once (`400` on repeat cancel), atomically restoring seats.

## Project Structure

```text
backend/src/     Express app, repositories, services, middleware, SQLite schema/migrations
backend/tests/   Vitest + Supertest integration tests (auth, events, bookings)
frontend/src/    React 18 + Tailwind CSS SPA (Login, Register, Home, MyBookings, Admin)
frontend/tests/  Vitest + React Testing Library unit & component tests
prompts/         Raw AI session exports for submission transparency
```

## Screenshots

Run both backend and frontend locally (`http://localhost:5173`) and add screenshots to `docs/screenshots/` before final submission:

1. `docs/screenshots/01-login.png` — Login / Register with demo quick-fill
2. `docs/screenshots/02-dashboard.png` — Upcoming Events dashboard with search & filters and disabled Book states
3. `docs/screenshots/03-book-modal.png` — Book Tickets modal with quantity stepper & live total
4. `docs/screenshots/04-my-bookings.png` — My Bookings page with booking timestamps, status, and Cancel button
5. `docs/screenshots/05-admin-console.png` — Admin Console for creating, editing, deleting events, and adding seats

## My AI Usage

### Tools Used

- **Cursor Grok 4.6 (Grok Build)** — Used for the initial scaffold and baseline implementation of the Express + SQLite backend, React + Tailwind SPA, and initial test suite (`prompts/cursor-grok-build.md`).
- **Antigravity (Gemini)** — Used to audit the codebase against every requirement in the assessment PDF, follow Red-Green-Refactor TDD cycles to catch and fix edge-case bugs, repair frontend TypeScript errors, replace native browser `prompt`/`confirm` dialogs with accessible modals, expand backend and frontend test coverage, and run full end-to-end verification.

### How AI Was Used

- **Requirement Auditing & TDD:** Wrote failing tests first (`RED`) to expose real bugs in the baseline code—including stale-JWT handling (`404` instead of `401`), SQLite foreign-key `500` crash when deleting events with cancelled bookings, permissive numeric coercion (`""` / `true`), rigid category `CHECK` constraints, date-only search boundary misses, and `NaN` display in `BookModal`—then implemented clean fixes (`GREEN`) and extracted shared validation helpers.
- **UI & TypeScript Fixes:** Fixed `Admin.tsx` strict `EventCategory` typing errors, added accessible labels and filter reset controls on `Home.tsx`, surfaced `bookedAt` timestamps on `MyBookings.tsx`, and added React Testing Library suites for all major views.
- **Verification:** Executed every test suite (`36` backend + `21` frontend tests), production builds (`tsc` & `vite build`), and a live full-stack HTTP & SSE end-to-end smoke check before finalizing.

### Reflection

Using AI tools accelerated scaffolding and boilerplate (Express route wiring, Tailwind utility layouts, and repetitive test cases), freeing attention for critical correctness details: SQLite `IMMEDIATE` transactions to prevent overselling, schema migrations, input type safety, and matching every business rule in the specification. The main pitfall encountered was that baseline AI-generated code can look complete while hiding subtle bugs (such as the `tsconfig` mismatch in `Admin.tsx`, FK deletion crashes on cancelled bookings, and missing edge-case tests). Pairing AI generation with strict TDD and full build/runtime verification ensured every requirement actually passed without errors.
