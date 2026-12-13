# 🎟️ Tixly: Event Ticket Booking System

[![CI](https://github.com/rishitbajaj/Event-booking-system/actions/workflows/ci.yml/badge.svg)](https://github.com/rishitbajaj/Event-booking-system/actions/workflows/ci.yml)
![Backend tests](https://img.shields.io/badge/backend%20tests-131%20passing-brightgreen)
![Frontend tests](https://img.shields.io/badge/frontend%20tests-56%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/backend%20line%20coverage-98.4%25-brightgreen)

A full-stack **MERN** application (MongoDB, Express, React, Node.js) for browsing and booking tickets to concerts, conferences, sports and theatre events. Users register, log in, search and filter upcoming events, book tickets and manage their bookings. Admins create, update and delete events and add seats.

The backend was built with **Test-Driven Development**: every feature appears in the git history as a `test: … (red)` commit, followed by a `feat: … (green)` commit and, where useful, a `refactor:` commit.

![Events dashboard](docs/screenshots/02-events-dashboard.png)

---

## Contents
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
- [API reference](#api-reference)
- [Security](#security)
- [Running locally](#running-locally)
- [Running the tests](#running-the-tests)
- [Development process and TDD](#development-process-and-tdd)
- [Deployment](#deployment)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Users**
- Register and log in (JWT); the session persists across reloads and the user is logged out automatically when the token expires.
- Dashboard of upcoming events with live search by **name** and **venue**, **category** chips, a **date range** and a **price range**, plus **sorting** by date or price.
- Ticket-style event cards. The **Book** button opens a ticket picker and is **disabled when the event is sold out or has already started**.
- **My Bookings** page with status badges, spend summary and a **Cancel** button (with confirmation) only on bookings that can still be cancelled.

**Admins**
- Event console listing all events, past ones included: **create**, **edit**, **delete** (with confirmation) and **add seats**.

**UX**
- Responsive from 360 px phones to desktops.
- Toasts, loading, empty and error states.
- Accessible dialogs: Escape and backdrop click close them, and they carry ARIA roles.

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB with Mongoose 9 |
| API | Node.js 24, Express 5, JWT (`jsonwebtoken`), `bcryptjs` |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, TanStack Query, axios |
| Backend tests | Jest, Supertest, `mongodb-memory-server` (an isolated real `mongod` per test file) |
| Frontend tests | Vitest, React Testing Library, user-event, jsdom |

> The in-memory MongoDB server is used **only by the test suite**. The application itself always connects to a real MongoDB through `MONGO_URI`.

## Architecture

```
event-booking/
├── backend/
│   ├── src/
│   │   ├── app.js            # Express app factory (used by server and tests)
│   │   ├── server.js         # connects to MongoDB and starts listening
│   │   ├── seed.js           # admin + demo user + sample events
│   │   ├── routes/           # URL → middleware → controller wiring
│   │   ├── controllers/      # thin HTTP adapters (req → service → res)
│   │   ├── services/         # business rules (auth, events, bookings, tokens)
│   │   ├── repositories/     # all MongoDB queries (services never touch Mongoose)
│   │   ├── validators/       # input validation + normalisation
│   │   ├── models/           # Mongoose schemas: User, Event, Booking
│   │   ├── middleware/       # authenticate, requireAdmin, error handler
│   │   └── errors/           # AppError hierarchy (400/401/403/404/409)
│   └── tests/                # integration + unit specs
├── frontend/
│   └── src/
│       ├── api/              # axios client + endpoint wrappers
│       ├── context/          # AuthContext, ToastContext
│       ├── components/       # EventCard, BookingModal, EventFilters, modals…
│       ├── pages/            # Auth, Events, MyBookings, Admin
│       └── utils/            # pure rules (bookability, cancellability), formatting
├── docs/                     # DECISIONS.md, screenshots, test report
└── prompts/                  # raw AI chat history
```

**Design notes** (the reasoning and trade-offs behind each one are in [`docs/DECISIONS.md`](docs/DECISIONS.md))
- **Layered, single-responsibility modules.**
  - Controllers only translate HTTP.
  - Services own the rules and throw domain errors (`ConflictError`, `ForbiddenError`, …).
  - Repositories hold every MongoDB query, so services never touch Mongoose (Dependency Inversion).
  - One central error handler maps those errors to status codes, so no service knows about HTTP.
- **Validation is declarative.** Each event field has one rule function, and both *create* (all fields required) and *partial update* (only the fields sent) reuse the same rules.
- **Concurrency safety without transactions.** Seat changes use atomic, conditional MongoDB updates, so no replica set is needed (see below).
- **Defence in depth.** The UI disables impossible actions up front (sold out, started, already cancelled), but the API is the source of truth and enforces every rule itself.

## Business rules and how they are enforced

| Rule | Implementation |
|---|---|
| **Unique event code** | Codes are stored upper-case, behind a unique index. Create and update both check first and return **409** `Event code X already exists`. A unique-index violation from a race is also turned into 409. |
| **Ticket count** | Must be an integer ≥ 1, otherwise **400** and nothing changes. Seats are reserved with **one conditional update**: `findOneAndUpdate({ _id, dateTime: { $gt: now }, seatsAvailable: { $gte: n } }, { $inc: { seatsAvailable: -n } })`. When it matches nothing, the API reports the exact reason: not found, already started, sold out, or `only N seats available`. Seats can never go negative, even under concurrent requests (covered by a test that fires three bookings at once). |
| **No past events** | Bookings for events whose start time has passed are rejected (part of the same atomic condition). Events cannot be created or moved into the past. |
| **Booking record** | Each booking stores the user, the event, the ticket count, `totalPrice` (a snapshot of price × tickets at booking time, unaffected by later price edits), `bookedAt` and `status` (`confirmed` or `cancelled`). |
| **Cancellation** | Only the owner may cancel (**403** for anyone else, admins included), and only before the event starts (**400**). The change from `confirmed` to `cancelled` is a single atomic update, so seats are returned exactly once and a second cancel gets **409**, even when two cancels race. |
| **Admins** | Registration always creates a normal `user`, and a `role` sent by the client is ignored. Admins are created by the seed script. |
| **Deleting an event** | Its confirmed bookings are marked `cancelled`, so users see what happened in My Bookings. |

## API reference

All endpoints except auth require `Authorization: Bearer <token>`. Errors always have the shape `{ "error": "message" }`.

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Query: `name`, `venue`, `category`, `from`, `to` (ISO dates), `minPrice`, `maxPrice`. Without `from`, only upcoming events are returned. |
| POST | `/api/events` | admin | Create `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` |
| PUT | `/api/events/:id` | admin | Partial update of any of the fields above |
| DELETE | `/api/events/:id` | admin | `204`; cancels the event's confirmed bookings |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201` booking (with event) |
| GET | `/api/bookings/me` | user | The caller's bookings, newest first, with event details |
| POST | `/api/bookings/:id/cancel` | owner | Cancels the booking and returns its seats |

`category` is one of `concert`, `conference`, `sports`, `theatre`.

## Security

- Passwords are hashed with **bcrypt**; the hash is excluded from every query unless explicitly selected.
- **JWT** bearer tokens expire (`JWT_EXPIRES_IN`). The user is re-read from the database on each request, so deleted users and role changes take effect immediately.
- **No self-assigned admins.** A `role` in the registration body is ignored.
- **Rate limiting** on `/api/auth/*` (20 attempts per 15 minutes per IP by default) returns `429`.
- **Helmet** security headers (including a Content-Security-Policy), and the `x-powered-by` header is removed.
- JSON bodies are capped at **10 kB** (`413` above that); malformed JSON returns `400`.
- Search input is **regex-escaped**, so user text can't inject a pattern. Ids are validated before they reach the database.
- Login uses the same message for "unknown email" and "wrong password", so it doesn't reveal which accounts exist.

## Running locally

### Quick start (from the repo root)
```bash
npm run install:all          # installs root, backend and frontend dependencies
cp backend/.env.example backend/.env   # set JWT_SECRET; MongoDB must be running (see below)
npm run seed                 # admin + demo user + sample events
npm run dev                  # API on :5000 and web app on :5173, together
```
Other root scripts: `npm test` (both suites), `npm run test:coverage`, `npm run lint`, `npm run build`.

The step-by-step setup for each part follows.

### Prerequisites
- **Node.js 20+** (developed on Node 24)
- **MongoDB**, from any one of these:
  - **Docker:** `docker compose up -d` from the repo root starts MongoDB 8 on `localhost:27017`.
  - **MongoDB Atlas (free tier):** put your connection string in `MONGO_URI`.
  - **A local install of MongoDB Community Server.**

### 1. Backend
```bash
cd backend
cp .env.example .env        # then set JWT_SECRET (and MONGO_URI if not local)
npm install
npm run seed                # creates admin + demo user + 8 sample events
npm run dev                 # API on http://localhost:5000 (nodemon)
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/event-booking` | MongoDB connection string |
| `JWT_SECRET` | *(required)* | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CLIENT_ORIGIN` | `*` | Allowed CORS origin |

`npm run seed -- --reset` wipes events and bookings before seeding.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```
For a production build pointing at a deployed API: `VITE_API_URL=https://your-api.example.com/api npm run build`.

### 3. Log in
| Role | Email | Password |
|---|---|---|
| Admin | `admin@tixly.dev` | `admin123` |
| User | `user@tixly.dev` | `user1234` |

Or register a new account. New accounts are always regular users.

## Running the tests

```bash
cd backend  && npm test              # 131 tests
cd backend  && npm run test:coverage # + coverage table
cd frontend && npm test              # 56 tests
cd frontend && npm run test:coverage
```

The backend tests need no MongoDB install: `mongodb-memory-server` downloads a `mongod` binary the first time and starts a fresh instance for each test file.

**Latest results:** see [`docs/test-report`](docs/test-report/README.md).

| Suite | Tests | Line coverage |
|---|---|---|
| Backend | **131 passing** | **98.4%** |
| Frontend | **56 passing** | **88.3%** |

GitHub Actions runs both suites, the linter and a production build on every push.

## Development process and TDD

The git history is meant to be read: `git log --oneline --reverse`.

**Backend: strict red → green → refactor.**
- Every slice starts with a `test: … (red)` commit whose specs fail against the code at that point:
  - auth;
  - events;
  - bookings;
  - security hardening.
- A `feat: … (green)` commit then makes them pass.
- `refactor:` commits follow with the suite still green. The largest one introduced the repository layer without changing a single test.

**Frontend: an honest note.** The first version of the UI was written before its tests.
- To produce a red commit, the implementation files were moved aside, the new tests were run and seen to fail, and the tests were committed before the files were restored. The raw AI log in `prompts/` shows this.
- I don't count that as real test-first development.
- The later frontend changes were done properly test-first, with the specs committed and failing before any implementation existed:
  - `test: specify partial event edits and uncapped ticket stepper (red)` → `fix: … (green)`
  - `test: specify sorting events by date or price (red)` → `feat: sort events … (green)`
- The other frontend tests (pages, route guard) were added afterwards as coverage, and their commit messages say so.

## Deployment

In production the Express server also serves the built React app, so **the whole system deploys as one web service on one origin**. No CORS or API-URL configuration is needed.

**Render + MongoDB Atlas (free tiers):**
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow network access from `0.0.0.0/0`, and copy the connection string.
2. In [Render](https://render.com): **New → Blueprint**, then pick this repository. [`render.yaml`](render.yaml) configures the build, the start command, the health check and a generated `JWT_SECRET`.
3. Set `MONGO_URI` to the Atlas connection string, then deploy.
4. Seed once from your machine: `MONGO_URI="<atlas uri>" npm run seed`.

To run the same setup locally: `npm run build`, then `NODE_ENV=production npm start`, and open http://localhost:5000.

## Screenshots

| | |
|---|---|
| **Login** ![](docs/screenshots/01-login.png) | **Search and filters** ![](docs/screenshots/03-search-filters.png) |
| **Booking modal** ![](docs/screenshots/04-booking-modal.png) | **Booking confirmed** ![](docs/screenshots/05-booking-confirmed-toast.png) |
| **My Bookings** ![](docs/screenshots/06-my-bookings.png) | **Cancel confirmation** ![](docs/screenshots/07-cancel-confirmation.png) |
| **Admin console** ![](docs/screenshots/08-admin-console.png) | **Admin: create event** ![](docs/screenshots/09-admin-create-event.png) |
| **Admin: add seats** ![](docs/screenshots/10-admin-add-seats.png) | **Mobile** ![](docs/screenshots/11-mobile-dashboard.png) |

---

## My AI Usage

### Tools used
- **Claude Code** (Anthropic's agentic coding CLI, model **Claude Opus 5.5**): the only AI tool used. The complete, unedited session logs are in [`prompts/`](prompts/).

### How I used it
- **Planning:**
  - I gave Claude Code the assessment PDF and asked it to propose a plan first: stack, folder structure, data model, how each business rule would be enforced, the order of TDD slices, and the commit strategy.
  - I reviewed the plan and changed one decision: **JavaScript instead of TypeScript**.
- **Writing tests first:**
  - For each backend slice (auth → events → bookings), Claude Code drafted the Jest/Supertest specs from the brief's rules.
  - We ran them to confirm they failed and committed them as the *red* step.
  - I checked that each rule in the brief had a test, including edge cases such as concurrent bookings, a double cancel, and a price change after booking.
- **Implementation:** Claude Code wrote the models, services, controllers and routes to make the specs pass. These are the *green* commits. Refactors (for example, replacing a deprecated Mongoose option and removing duplicate validation helpers) were separate commits with the suite still green.
- **Debugging:**
  - The first test run hung. Claude Code traced it to the MongoDB driver loading `os` through a dynamic `import()`. Jest's CommonJS sandbox can't do that, so the handshake metadata was dropped and the server rejected the connection.
  - The fix was to inject the `runtimeAdapters.os` option in the test setup.
- **Frontend:** Claude Code generated the React components and Tailwind styling, plus component tests for the booking-critical UI: the disabled Book button, the ticket picker and the Cancel button's visibility.
- **Verification:**
  - Claude Code ran the full stack against a real on-disk MongoDB and smoke-tested the API with `curl`.
  - It captured the screenshots with Playwright driving the local Edge browser. Reviewing those screenshots surfaced a time-zone bug in the seed data, which was then fixed.
- **Hardening and review:** in a second pass I asked Claude Code to make the project production-quality.
  - It added security hardening (Helmet, auth rate limiting, body-size limits), again test-first.
  - It added validator unit tests and more component and page tests.
  - It added a CI workflow and a one-service deployment blueprint.
  - Its review of the admin UI found a real bug: the edit form re-sent every field, so editing a past event failed. That was fixed with a red → green pair of commits.
- **Final pass:**
  - Claude Code introduced a repository layer, refactoring with the suite green.
  - It added a sorting feature, strictly test-first.
  - It wrote [`docs/DECISIONS.md`](docs/DECISIONS.md), which explains the trade-offs behind each design choice.
- **Documentation:** this README and the test report were drafted by Claude Code and reviewed by me.

Every commit that involved AI carries a `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

### Reflection
<!-- ✍️ Personalise this section in your own words before submitting. It is meant to be your reflection. -->
AI let me spend most of my time on **decisions and verification** rather than typing:
- deciding how each rule should behave (for example, whether admins may cancel other people's bookings, and what happens to bookings when an event is deleted),
- reviewing the generated tests against the brief,
- checking the app in the browser.

TDD with an AI assistant worked well. Writing the specs first gave me a precise, checkable contract, and a failing test is an unambiguous instruction for the AI. The green run is objective evidence that the generated code does what I asked.

Where AI needed supervision:
- Generated code can look right and still be subtly wrong. The concurrency tests exist because a naive "read seats, then write seats" implementation would pass the simple tests and still oversell.
- Tool output (versions, deprecation warnings, a hanging test run) has to be read rather than assumed.

I treated the AI as a fast pair programmer whose work I review, not as an authority.
