# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)**, real-time seat synchronization over Server-Sent Events (SSE), atomic SQLite transactions, and a responsive 3D interactive React + Tailwind CSS interface.

## Highlights

- **JWT Authentication & Role Guards:** Secure registration and login with `bcryptjs` password hashing and role-based access (`user` vs `admin`).
- **Real-Time Live Inventory (SSE):** Instant seat and event updates pushed over `/api/events/stream` whenever tickets are booked, cancelled, or updated.
- **Interactive 3D Booking & Digital Passes:** Tilted 3D venue seat-map preview in the booking dialog, pointer-tracked 3D event cards, and 3D flippable digital passes with deterministic QR codes and SVG export.
- **Search & Multi-Criteria Filtering:** Filter upcoming events by name, venue, category, date range, and price range.
- **Admin Operations Console:** Create, update, and delete events, add seats, toggle between card and table views, view remaining capacity metrics, and export inventory to CSV.
- **Persistent SQLite Storage:** File-backed SQLite database (`better-sqlite3`) using `IMMEDIATE` transactions to prevent overselling under concurrent requests.

## Tech Stack

- **Backend:** Node.js, TypeScript, Express, SQLite (`better-sqlite3`), `bcryptjs`, `jsonwebtoken`, Vitest + Supertest
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Vitest + React Testing Library

## Local Setup & Run

**Prerequisites:** Node.js 20+ (tested on Node.js 24.15.0 / npm 11.12.1)

```bash
git clone https://github.com/keshavagr025/booking-kata.git
cd booking-kata
npm run install:all
```

### 1. Start the Backend

```bash
cd backend
copy .env.example .env   # Windows (macOS/Linux: cp .env.example .env)
npm run seed             # Optional — server also seeds automatically on an empty DB
npm run dev
```

- API runs at `http://localhost:5000` (health check: `GET /api/health`, OpenAPI spec: `GET /api/docs`).
- SQLite database file is saved to `backend/data/event_booking.db`.

Seeded demo credentials:

| Role  | Email                | Password    |
| ----- | -------------------- | ----------- |
| Admin | `admin@eventhub.com` | `Admin@123` |
| Guest | `guest@eventhub.com` | `Guest@123` |

### 2. Start the Frontend

In a second terminal from the repository root:

```bash
cd frontend
npm run dev
```

- Web app runs at `http://localhost:5173` (Vite proxies `/api/*` requests to `http://localhost:5000`).

### 3. Run Tests & Production Builds

From the repository root:

```bash
npm test              # 36 backend integration tests + 22 frontend tests
npm run test:coverage # Coverage reports for backend and frontend
npm run build         # Compiles backend TypeScript and builds frontend bundle
```

Detailed test results are recorded in [TEST_REPORT.md](TEST_REPORT.md).

## Deployment

### Render (Full-Stack Single Service)

1. In [Render](https://render.com), select **New + -> Blueprint** (uses [render.yaml](render.yaml)) or **New + -> Web Service** connected to `keshavagr025/booking-kata`.
2. If configuring manually as a Web Service:
   - **Build Command:** `npm --prefix backend install --include=dev && npm --prefix backend run build && npm --prefix frontend install --include=dev && npm --prefix frontend run build`
   - **Start Command:** `npm start`
   - **Environment Variables:** `JWT_SECRET`, `DATABASE_PATH=./data/event_booking.db`, `CORS_ORIGIN`, `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`.
3. Express automatically serves `frontend/dist` in production (`NODE_ENV=production`).

### GitHub Actions & GitHub Pages

- **CI (`.github/workflows/ci.yml`):** Automatically runs all backend and frontend tests and builds on every push or pull request to `main`.
- **GitHub Pages (`.github/workflows/deploy-pages.yml`):** Enable **Settings -> Pages -> Source: GitHub Actions** and optionally set repository variable `VITE_API_URL` to your deployed backend URL.
- **Vercel (`frontend/vercel.json`):** Import the repository with Root Directory `frontend` and set `VITE_API_URL` to your backend URL.

## API Reference

All `/api/events*` and `/api/bookings*` endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| `GET` | `/api/health` | Public | Service health check |
| `GET` | `/api/docs` | Public | OpenAPI 3.0 specification |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Authenticated | List upcoming events (`?includePast=true` for all) |
| `GET` | `/api/events/stream` | Authenticated | SSE stream for real-time event and seat updates |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `dateFrom`/`startDate`, `dateTo`/`endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Authenticated | Get event by ID |
| `POST` | `/api/events` | Admin only | Create event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin only | Delete event (blocked if confirmed bookings exist) |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets `{ "tickets": 2 }` atomically |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add seats `{ "seats": 50 }` |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel booking before event start and restore seats |

### Business Rules Enforced

- **Unique Event Code:** Case-insensitive uniqueness across create and update operations.
- **Ticket Validation:** Whole integers $\ge 1$ and $\le$ `seatsAvailable`, processed inside immediate SQLite transactions (`WHERE id = ? AND seats_available >= ?`) so invalid or competing requests never oversell.
- **No Past Events:** Past or started events cannot be booked (`400`) and disable booking in the UI.
- **Booking Snapshot:** Records `userId`, `eventId`, `tickets`, `totalPrice` (price at booking time × tickets), `bookedAt`, `cancelledAt`, and `status` (`confirmed` / `cancelled`).
- **Cancellation Rules:** Only the booking owner can cancel before the event starts and only once, atomically returning tickets to `seatsAvailable`.

## Project Structure

```text
.github/workflows/  GitHub Actions CI and GitHub Pages workflows
backend/src/        Express API, repositories, services, SSE stream, SQLite schema
backend/tests/      Vitest + Supertest integration tests
frontend/src/       React 18 + Tailwind CSS SPA with real-time sync and 3D components
frontend/tests/     Vitest + React Testing Library unit & component tests
prompts/            Session prompt exports
render.yaml         Render full-stack Blueprint configuration
```

## Screenshots

Capture screenshots in `docs/screenshots/` when running locally at `http://localhost:5173`:

1. `docs/screenshots/01-login.png` — Login / Registration screen
2. `docs/screenshots/02-dashboard.png` — Upcoming events dashboard with search & filters
3. `docs/screenshots/03-book-modal.png` — Booking modal with 3D venue seat-map preview
4. `docs/screenshots/04-my-bookings.png` — My Bookings with 3D flippable QR pass & Cancel action
5. `docs/screenshots/05-admin-console.png` — Admin console for event CRUD and seat management

## My AI Usage

### Tools Used

- **Cursor (Grok)** and **Gemini** — Used as AI coding assistants for initial scaffolding, generating test boilerplate, drafting UI components, and reviewing edge cases.

### How AI Was Used

- **API & Schema Design:** Drafted the Express router/service/repository structure and SQLite schema, then refined transaction boundaries, validation rules, and SSE broadcasting against the specification.
- **Test-Driven Development:** Generated starter unit/integration test cases around authentication, event uniqueness, ticket bounds, concurrency, and cancellation rules, followed by manual verification.
- **Frontend Implementation:** Accelerated Tailwind CSS layouts, modal workflows, and 3D card/ticket styling while keeping business logic aligned with backend constraints.

### Reflection

AI tools helped reduce repetitive boilerplate across Express endpoints, TypeScript interfaces, and Tailwind components so I could focus more on transactional correctness, edge-case testing, and user experience. Reviewing every generated change against automated tests ensured high reliability across the stack.
