# Test Report

Generated on 2026-12-13. The full raw output (every test name and the per-file coverage tables) is in:

- [`backend-test-report.txt`](./backend-test-report.txt): `cd backend && npm run test:coverage`
- [`frontend-test-report.txt`](./frontend-test-report.txt): `cd frontend && npm run test:coverage`

The same suites run on every push in GitHub Actions (`.github/workflows/ci.yml`).

## Summary

| Suite | Test files | Tests | Result | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|---|
| Backend (Jest + Supertest + mongodb-memory-server) | 8 | **131** | ✅ all passing | 97.7% | 90.3% | 100% | **98.4%** |
| Frontend (Vitest + React Testing Library) | 11 | **56** | ✅ all passing | 87.0% | 83.7% | 79.0% | **88.3%** |

## Backend suites

| Suite | What it proves |
|---|---|
| `auth.test.js` | Registration: 201, hashed password, normalised email, role can't be self-assigned, duplicate → 409, invalid input → 400. Login: returns a token, and the same 401 for a wrong password or an unknown email. |
| `authMiddleware.test.js` | Missing or invalid token → 401; a token for a deleted user → 401; a valid token attaches the user; `requireAdmin` → 403 for regular users. |
| `events.test.js` | Every event route requires auth; create, update, delete and add-seats are admin-only. **Event codes are unique (case-insensitive) on create and update → 409.** Field validation; upcoming list sorted by date; search by name, venue, category, date range and price range, combined and regex-safe. |
| `bookings.test.js` | A booking stores user, event, tickets, total price, timestamp and status. **Ticket count must be a whole number ≥ 1 and ≤ seats available, and seats stay unchanged on rejection.** **Started events can't be booked**; sold-out handling; the price snapshot survives later price changes; **no overselling under concurrent requests**; users only see their own bookings. **Only the owner can cancel, only before the event starts, never twice (also when two cancels race), and seats come back exactly once.** Deleting an event cancels its bookings. |
| `security.test.js` | Helmet headers; auth rate limit (429) that applies to auth routes only; oversized body → 413; the built SPA is served with an index.html fallback, while unknown `/api` routes still return a JSON 404. |
| `validators.test.js` | Pure unit tests of the validation layer: normalisation, partial updates, query parsing, regex escaping, integer rules. |
| `errorHandler.test.js` | Domain errors, Mongoose cast and validation errors, malformed JSON, the generic 500. |
| `health.test.js` | App skeleton and the JSON 404. |

## Frontend suites

| Suite | What it proves |
|---|---|
| `eventRules.test.js` | When an event is bookable (sold out / started) and when a booking is cancellable; ticket-count validation. |
| `sortEvents.test.js` | Sorting by date and by price (ascending or descending, with date as tie-breaker); the input array is not mutated. Written test-first. |
| `searchParams.test.js` | Mapping filter state to API query params, including date-only → day bounds. |
| `EventCard.test.jsx` | Book button calls back with the event, and is **disabled when sold out or started**. |
| `BookingModal.test.jsx` | Ticket stepper is bounded by seats available; live total; typed values are validated; API errors are shown. |
| `EventFormModal.test.jsx` | Create sends every field with typed values; **edit sends only changed fields** (a past event can be renamed); API errors keep the form open. |
| `MyBookingsPage.test.jsx` | **Cancel is shown only for cancellable bookings**; cancel after confirmation; empty state. |
| `EventsPage.test.jsx` | Lists events; switches to search when filters are applied; full booking flow with a toast; empty state. |
| `AdminPage.test.jsx` | Lists all events including past ones; add seats; delete with confirmation; create form. |
| `AuthPages.test.jsx` | Login and registration store the session and redirect; API errors are shown. |
| `ProtectedRoute.test.jsx` | Anonymous visitors → /login; admin routes reject regular users. |
