# Staybnb

An Airbnb-style booking app: search homes, book them, manage trips and wishlists, and host your own places.

It's a student project inspired by Airbnb and isn't affiliated with Airbnb, Inc. The name, logo, icons and code are original. No payment is ever taken.

## Run it

You need Python 3.11+ and Node 20.9+. Use one terminal for each command.

```bash
# 1. API on http://localhost:8000 (creates and seeds the database on first start)
cd backend && python -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/uvicorn app.main:app --port 8000

# 2. Site on http://localhost:3000
cd frontend && npm install && npm run dev
```

On Windows PowerShell, use this for the API:

```powershell
cd backend; python -m venv .venv; .venv\Scripts\pip install -r requirements.txt; .venv\Scripts\uvicorn app.main:app --port 8000
```

| Demo account | Email | What to try |
|---|---|---|
| Guest | `guest@staybnb.demo` | Upcoming, pending and past trips, a review to write, wishlists |
| Host | `host@staybnb.demo` | Two requests to answer, a current guest, earnings, Superhost status |

The login window has a button for each. The test card is `4242 4242 4242 4242`, with any future expiry, CVV and postcode.

```bash
cd backend && .venv/bin/python -m pytest          # 65 tests
cd backend && .venv/bin/python -m app.seed.run --reset   # fresh demo data
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

Interactive API docs are at <http://localhost:8000/docs>.

## What's included

- **Search:** place, dates (exact or ± a few days), guests, categories, filters with a price histogram, map with price pins, pagination and infinite scroll
- **Listing page:** photo tour, amenities, availability calendar, live price breakdown, reviews with search and sort, map, host profile
- **Booking:** Instant Book or request to book, checkout with mock card, confirmation, receipt, cancellation with the exact refund shown first
- **Trips, wishlists, notifications:** including notes and view-only share links
- **Hosting:** 14-step listing wizard with saved drafts, full editor, photo upload and reordering, calendar with blocking and custom prices, requests, reservations, earnings, Superhost progress
- **Reviews:** two-way and hidden until both sides have written, or 14 days pass
- Responsive from phone to desktop, with loading, empty and error states

## Tech stack

| Part | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, TanStack Query, Zustand, React Leaflet, date-fns |
| Backend | Python, FastAPI, SQLAlchemy 2, Pydantic 2 |
| Database | SQLite (foreign keys on, WAL mode) |
| Tests | pytest |

## Architecture

```
Browser ──> Next.js ──/api/* rewrite──> FastAPI router ──> service ──> repository ──> SQLite
                                                             └──> engine (pure rules)
```

```
backend/app/
  core/          settings, database and transactions, errors, clock
  models/        tables
  schemas/       request and response shapes
  routers/       HTTP only: parse, authorise, call a service
  services/      use cases and transactions
  repositories/  shared queries
  engines/       pricing, availability, cancellation, badges, ranking (no I/O)
  seed/          demo data
frontend/src/
  app/           routes, grouped into (guest), (checkout) and (host)
  components/    by feature: search, detail, booking, trips, hosting, ui, ...
  hooks/         server state
  lib/           API client, types, formatting, URL state
  stores/        small UI state: toasts, login window, currency
```

[ARCHITECTURE_NOTES.md](ARCHITECTURE_NOTES.md) explains why it's built this way. [ASSUMPTIONS.md](ASSUMPTIONS.md) lists the rules I had to choose.

## Database

```mermaid
erDiagram
  users ||--o{ sessions : "logs in with"
  users ||--o{ listings : hosts
  users ||--o{ bookings : makes
  users ||--o{ wishlists : owns
  users ||--o{ notifications : receives
  users ||--o{ reviews : writes
  users ||--o{ listing_reports : files
  listings ||--o{ listing_photos : has
  listings ||--o{ listing_rooms : has
  listings ||--o{ calendar_blocks : has
  listings ||--o{ listing_reports : receives
  listings ||--o{ bookings : receives
  listings ||--o{ reviews : receives
  listings ||--o{ listing_amenities : ""
  amenities ||--o{ listing_amenities : ""
  listings ||--o{ listing_categories : ""
  categories ||--o{ listing_categories : ""
  bookings ||--o{ booking_events : "audit trail"
  bookings ||--o{ payments : ledger
  bookings ||--o{ reviews : "up to 2"
  wishlists ||--o{ wishlist_items : contains
  listings ||--o{ wishlist_items : "saved in"
```

| Table | Purpose and key columns |
|---|---|
| `users` | Guests and hosts: `email` (unique), `is_host`, `response_rate`, `is_superhost` |
| `sessions` | `token_hash` (primary key), `user_id`, `expires_at` |
| `listings` | Location, capacity, prices, stay rules, `status` (draft, listed, unlisted), cached `rating` and `is_guest_favorite`, `deleted_at` |
| `listing_photos`, `listing_rooms` | Ordered photos (position 0 is the cover), and beds per room |
| `calendar_blocks` | `[start_date, end_date)` with `is_blocked` or `price_override` |
| `amenities`, `categories` | Lookups, joined through `listing_amenities` and `listing_categories` |
| `bookings` | Stay, guests, `status`, `confirmation_code`, `expires_at`, and a copy of every price line and the cancellation policy |
| `booking_events` | One row per status change: from, to, who, when |
| `payments` | Append-only mock ledger of authorisations, captures, voids and refunds |
| `reviews` | Unique per booking and author role, six category scores, `status`, `window_closes_at` |
| `wishlists`, `wishlist_items` | Lists with a `share_token`; a listing appears once per list |
| `notifications`, `listing_reports` | Booking updates, and reported listings |

Money is stored as whole paise. Dates are plain dates, and timestamps are UTC. Indexes cover city and status, price, map position, and bookings by listing and dates.

## API

Everything is under `/api/v1`. Errors always look like `{"error": {"code", "message", "fields"}}`.

| Area | Endpoints |
|---|---|
| Account | `POST /auth/signup`, `/auth/login`, `/auth/logout` · `GET /me` · `POST /me/become-host` · `GET /notifications` · `POST /notifications/read` |
| Browse | `GET /listings`, `/listings/count`, `/categories`, `/amenities`, `/places` |
| Listing | `GET /listings/{id}`, `/availability`, `/price-quote`, `/reviews` · `POST /listings/{id}/report` |
| Bookings | `POST /bookings` · `GET /bookings/me`, `/bookings/{code}`, `/bookings/{code}/cancel-preview` · `POST /bookings/{code}/cancel`, `/review` |
| Wishlists | `GET, POST /wishlists` · `GET, PATCH, DELETE /wishlists/{id}` · `POST, PATCH, DELETE /wishlists/{id}/items/…` · `GET /wishlists/shared/{token}` |
| Host listings | `GET, POST /host/listings` · `GET, PATCH, DELETE /host/listings/{id}` · `POST …/publish`, `…/unlist` · `GET, PUT …/calendar` · `POST /host/uploads` |
| Host bookings | `GET /host/today`, `/host/bookings`, `/host/earnings`, `/host/superhost-progress` · `POST /host/bookings/{code}/accept`, `/decline`, `/cancel`, `/review` · `POST /host/reviews/{id}/reply` |
| Health | `GET /health` |

## What's mocked or left out

- **Payments:** a card number is checked in the browser, and only its last four digits are sent. Nothing is charged.
- **Login:** email only, with no password or verification. Google and Apple buttons are placeholders.
- **Messages, Experiences, Services** and footer pages show "coming soon".
- **Currency** switches the display at a fixed rate. Bookings stay in rupees.
- Listings, people and reviews are invented. Photos are from Unsplash, avatars are placeholders, and maps use OpenStreetMap.

## Deploy

**API on Render.** Create a Blueprint from this repository; [render.yaml](render.yaml) has the settings. Set `FRONTEND_ORIGIN` to your Vercel address.

**API on Railway instead.** Set the root directory to `backend`, the start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and the variables `COOKIE_SECURE=true` and `FRONTEND_ORIGIN`. To keep data between deploys, attach a volume at `/data` and add `DATABASE_URL=sqlite:////data/staybnb.db` and `UPLOAD_DIR=/data/uploads`.

**Site on Vercel.** Import the repository, set the root directory to `frontend`, and set `API_ORIGIN` to the API's address with no trailing slash. It's read at build time, so redeploy if it changes.

Render's free plan sleeps when idle, so the first visit can take about a minute. It also has no permanent disk, so the demo data resets on restart.
