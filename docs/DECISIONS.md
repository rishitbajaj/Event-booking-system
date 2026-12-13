# Design decisions and trade-offs

The choices that shaped this codebase, why they were made, and what was traded away.

---

## 1. Atomic conditional updates instead of transactions (seat safety)

**Problem.** Two users book the last seats at the same moment. A naive "read seats, check, write seats" lets both pass the check, so seats are oversold and can go negative.

**Decision.** Reserve seats with one conditional update that the database evaluates atomically:

```js
Event.findOneAndUpdate(
  { _id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } }, // all rules in the filter
  { $inc: { seatsAvailable: -tickets } },
);
```

If the filter doesn't match, nothing changes. A second, read-only query then explains why (not found, started, sold out, or only N left), so the client still gets a precise error.

**Why not a multi-document transaction?** Transactions need a replica set, which complicates local setup, CI and free hosting. A single-document atomic update is enough here, because the only shared counter is `seatsAvailable`.

**Trade-off.** Booking spans two writes: reserving the seats and inserting the booking. If the insert fails, a compensating `$inc` gives the seats back. A crash in between could leak seats, which is acceptable for this scope. The fix would be a transaction or an outbox/reconciliation job.

**Proven by:** `bookings.test.js › never oversells when requests race for the last seats`.

## 2. Cancel exactly once

Cancellation is an atomic state transition, `findOneAndUpdate({ _id, status: 'confirmed' }, { status: 'cancelled' })`. Seats are released only by the request that actually won the transition, so two cancels in flight return seats once.

**Proven by:** `a concurrent double-cancel only returns the seats once`.

## 3. Price snapshot on the booking

`totalPrice` is computed when the booking is made and stored on the booking. If the admin later changes the ticket price, existing bookings don't change, just like a real receipt.

## 4. Layering: routes → controllers → services → repositories → models

| Layer | Knows about | Does not know about |
|---|---|---|
| Controller | HTTP (`req`, `res`) | Business rules, Mongoose |
| Service | Business rules, domain errors | HTTP, Mongoose |
| Repository | Mongoose queries | HTTP, business rules |

- Services throw domain errors (`ConflictError`, `ForbiddenError`, …), and a single error handler maps them to status codes.
- Swapping MongoDB for another store means rewriting the repositories only; services and their rules stay as they are (Dependency Inversion).
- The repository layer was added as a pure refactor with the whole suite green. That's the value of having a strong test net.

## 5. Declarative validation shared by create and update

Each event field has exactly one rule function: validate, normalise, or throw. *Create* runs every rule. *Partial update* runs only the rules for the fields that were sent. This removes duplicated rules and the bugs that come from rules drifting apart.

**Related UI decision:** the admin edit form sends only the changed fields. Otherwise, editing the name of a past event would re-send its (past) date and be rejected.

## 6. Event codes: case-insensitive uniqueness, enforced twice

- Codes are stored upper-case.
- A pre-check gives a friendly `409`.
- A unique index is the real guarantee. A duplicate-key error from a race is also mapped to `409`.

## 7. Authentication choices

- **JWT holds only the user id.** The user is re-read on every request, so a deleted user or changed role takes effect immediately. That costs one indexed lookup per request.
- **No self-registered admins.** `role` from the client is ignored; admins come from the seed script.
- **One message for "unknown email" and "wrong password"**, so the API doesn't reveal which accounts exist.
- **Rate limiting on `/api/auth/*` only**, against brute force, without throttling normal browsing.
- **Token in `localStorage`.** This is simple for a SPA calling an API, with the known trade-off of XSS exposure. Mitigations here: React escaping, a Helmet CSP, and no `dangerouslySetInnerHTML`. An httpOnly-cookie session would be the next step for a production system.

## 8. Testing strategy

| Level | Tool | Why |
|---|---|---|
| API integration (most tests) | Jest + Supertest + **mongodb-memory-server** | Exercises the real HTTP stack and real MongoDB semantics (atomic updates, unique indexes), so concurrency tests are meaningful. A mocked DB couldn't prove the no-oversell rule. |
| Pure unit | Jest | Validators and helpers: fast and exhaustive on edge cases |
| UI components and pages | Vitest + Testing Library | Tests behaviour through roles and labels the way a user sees it, which also enforces accessible markup |

The UI disables impossible actions (Book when sold out or started, Cancel once started), but **the API enforces every rule independently**. Frontend checks are for convenience; the backend is the authority.

## 9. One-service deployment

In production, Express serves the built React app with an SPA fallback, so UI and API share an origin. There's no CORS configuration, no API URL to bake into the build, and one service to deploy (`render.yaml`).

## 10. What I would do next

- Move auth to httpOnly cookies with refresh tokens.
- Add pagination for event lists and bookings.
- Make booking fully atomic with a transaction (or outbox) once a replica set is available.
- Track event capacity separately from seats available, to show "x% sold" bars.
- Write end-to-end tests (Playwright) for the main user journeys.
