# Test Report

Generated on 2026-12-13 from the commands below. The full raw output (every test name and the per-file coverage tables) is in:

- [`backend-test-report.txt`](./backend-test-report.txt): `cd backend && npm run test:coverage`
- [`frontend-test-report.txt`](./frontend-test-report.txt): `cd frontend && npm run test:coverage`

## Summary

| Suite | Test files | Tests | Result | Line coverage | Statement coverage | Branch coverage |
|---|---|---|---|---|---|---|
| Backend (Jest + Supertest + mongodb-memory-server) | 6 | 102 | ✅ all passing | 97.8% | 96.5% | 87.4% |
| Frontend (Vitest + React Testing Library) | 5 | 28 | ✅ all passing | 90.6%* | 86.5%* | 81.5%* |

\* Frontend coverage is measured over the modules the tests load: the business-rule utilities and the booking-critical components and page. Layout-only pages (admin console, auth pages) were verified manually in the browser (see the screenshots).

## Backend suites

| Suite | What it proves |
|---|---|
| `auth.test.js` | Registration (201, hashed password, normalised email, role cannot be self-assigned, duplicate → 409, validation → 400); login (token, generic 401 for wrong password/unknown email) |
| `authMiddleware.test.js` | Missing/invalid token → 401, token for a deleted user → 401, valid token attaches user; `requireAdmin` → 403 for users |
| `events.test.js` | Every event route requires auth; admin-only create/update/delete/add-seats; **unique event code (case-insensitive) on create and update → 409**; field validation; upcoming list sorted by date; search by name/venue/category/date range/price range, combined and regex-safe |
| `bookings.test.js` | Booking stores user, event, tickets, total price, timestamp, status; **ticket count must be a whole number ≥ 1 and ≤ seats, seats unchanged on rejection**; **no booking of started events**; sold out; price snapshot survives later price changes; **no overselling under concurrent requests**; my-bookings isolation; **cancel only by owner, only before start, never twice (also concurrently), seats returned exactly once**; deleting an event cancels its bookings |
| `errorHandler.test.js` | Domain errors, Mongoose cast/validation errors, malformed JSON, generic 500 |
| `health.test.js` | App skeleton and JSON 404 |
