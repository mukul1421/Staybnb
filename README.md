# Staybnb

[![Tests](https://github.com/mukul1421/Staybnb/actions/workflows/tests.yml/badge.svg)](https://github.com/mukul1421/Staybnb/actions/workflows/tests.yml)

An Airbnb-style booking app: search homes, book them, message hosts, manage trips and wishlists, and host your own places.

**Live site:** <https://staybnb-self-chi.vercel.app> · **API docs:** <https://staybnb.up.railway.app/docs>

It's a student project inspired by Airbnb and isn't affiliated with Airbnb, Inc. The name, logo, icons and code are original. No payment is ever taken.

## Try it in two minutes

Click **Log in** and pick a demo account at the bottom of the window. No password is needed. You can also use Google.

| Demo account | What to try |
|---|---|
| **Demo guest** (Aarav) | Trips in every state, a stay to review, wishlists, messages |
| **Demo host** (Priya) | Booking requests to answer, calendar, earnings, guest reviews, messages |

- **Book a stay:** choose a home, then pay with the test card `4242 4242 4242 4242`, any future expiry, any CVV and any postcode.
- **See messages arrive:** log in as the guest in one window and as the host in a private window. Open the same conversation under **Messages** in both.

The demo accounts are shared, so other visitors may have changed their data.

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

The same demo accounts work locally. Their emails are `guest@staybnb.demo` and `host@staybnb.demo`.

```bash
cd backend && .venv/bin/python -m pytest          # 83 tests
cd backend && .venv/bin/python -m app.seed.run --reset   # fresh demo data
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

Interactive API docs are at <http://localhost:8000/docs>.

## What's included

- **Search:** place, dates (exact or ± a few days), guests, categories, filters with a price histogram, map with price pins, numbered pages in search and a "Show more" button on Homes
- **Listing page:** photo tour, amenities, availability calendar, live price breakdown, reviews with search and sort, map, host profile
- **Booking:** Instant Book or request to book, checkout with mock card, confirmation, receipt, cancellation with the exact refund shown first
- **Trips, wishlists, notifications:** including notes and view-only share links
- **Hosting:** 14-step listing wizard with saved drafts, full editor, photo upload and reordering, calendar with blocking and custom prices, requests, reservations, earnings, Superhost progress
- **Reviews:** two-way and hidden until both sides have written, or 14 days pass. Guests see what hosts said about them, and hosts can check it before accepting a request
- **Messages:** one conversation per guest and listing, for both guests and hosts, with unread badges and new messages arriving within seconds
- **Accounts:** Google, GitHub, or email and password through Supabase (optional), plus an editable profile and photo
- **Airbnb-style motion:** the search bar shrinks into a pill on scroll, its highlight slides between fields, and sections rise into view. Devices set to reduce motion skip it.
- **Host landing page** with an earnings estimate based on real listing prices
- **Dark mode**, remembered on each device
- Responsive from phone to desktop, with loading, empty and error states

## Tech stack

| Part | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, TanStack Query, Zustand, React Leaflet, date-fns |
| Backend | Python, FastAPI, SQLAlchemy 2, Pydantic 2 |
| Database | SQLite (foreign keys on, WAL mode) |
| Sign-in and cloud photos | Supabase Auth and Storage (both optional) |
| Tests | pytest |

## Set up Supabase (optional)

Without Supabase, the app runs in demo mode: an email address is enough to log in, and photos are stored on the API server's disk. With it, sign-in is real. SQLite stays the database either way.

1. Create a project at [supabase.com](https://supabase.com) and copy its **URL** and **publishable key**.
2. Under **Authentication → URL Configuration**, set the Site URL and add these redirect URLs, plus the same two for your live site:
   `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/reset`
3. Under **Authentication → Providers**, turn on Google. It needs a client ID and secret from Google Cloud, whose allowed redirect address is `https://<project>.supabase.co/auth/v1/callback`. GitHub works the same way.
4. Copy each `.env.example` and fill in the Supabase values: `backend/.env` and `frontend/.env.local`. Restart both. The two halves must be configured together.
5. For cloud photos, create a **public** Storage bucket called `photos` and set `SUPABASE_SECRET_KEY` on the API only. If the bucket has another name, set `SUPABASE_BUCKET` too.

Supabase's built-in email service is only meant for testing, so set up your own SMTP server before relying on confirmation or password reset emails. Keep **Confirm email** on: without it, someone could sign up with an address they don't own.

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
  users ||--o{ conversations : "writes as guest"
  listings ||--o{ conversations : "is about"
  conversations ||--o{ messages : contains
  users ||--o{ messages : sends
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
| `users` | Guests and hosts: `email` (unique), `is_host`, `is_superhost` |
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
| `conversations` | Unique per listing and guest, with the last message each side has read |
| `messages` | `conversation_id`, `sender_id`, `body`, `created_at` |
| `notifications`, `listing_reports` | Booking updates, and reported listings |

Money is stored as whole paise. Dates are plain dates, and timestamps are UTC. Indexes cover city and status, price, map position, and bookings by listing and dates.

## API

Everything is under `/api/v1`. Errors always look like `{"error": {"code", "message", "fields"}}`.

| Area | Endpoints |
|---|---|
| Account | `POST /auth/signup`, `/auth/login`, `/auth/supabase`, `/auth/logout` · `GET, PATCH /me` · `GET /me/reviews` · `POST /me/avatar` · `POST /me/become-host` · `GET /notifications` · `POST /notifications/read` |
| Browse | `GET /listings`, `/listings/count`, `/categories`, `/amenities`, `/places` |
| Listing | `GET /listings/{id}`, `/availability`, `/price-quote`, `/reviews` · `POST /listings/{id}/report` |
| Bookings | `POST /bookings` · `GET /bookings/me`, `/bookings/{code}`, `/bookings/{code}/cancel-preview` · `POST /bookings/{code}/cancel`, `/review` |
| Messages | `GET, POST /conversations` · `GET /conversations/unread`, `/conversations/{id}` · `POST /conversations/{id}/messages`, `/read` · `POST /bookings/{code}/conversation` |
| Wishlists | `GET, POST /wishlists` · `GET, PATCH, DELETE /wishlists/{id}` · `POST, PATCH, DELETE /wishlists/{id}/items/…` · `GET /wishlists/shared/{token}` |
| Host listings | `GET, POST /host/listings` · `GET, PATCH, DELETE /host/listings/{id}` · `POST …/publish`, `…/unlist` · `GET, PUT …/calendar` · `POST /host/uploads` |
| Host bookings | `GET /host/today`, `/host/bookings`, `/host/reviews`, `/host/earnings`, `/host/superhost-progress` · `POST /host/bookings/{code}/accept`, `/decline`, `/cancel`, `/review` · `GET /host/bookings/{code}/guest-reviews` · `POST /host/reviews/{id}/reply` |
| Health | `GET /health` |

## What's mocked or left out

- **Payments:** a card number is checked in the browser, and only its last four digits are sent. Nothing is charged.
- **Login:** real when Supabase is set up. Otherwise an email address is enough. The two demo accounts never need a password, so treat them as public.
- **Experiences and Services** show "coming soon". They would each be a separate product.
- **Currency** switches the display at a fixed rate. Bookings stay in rupees.
- Listings, people and reviews are invented. Photos are from Unsplash, avatars are placeholders, and maps use OpenStreetMap.

## Deploy

**API on Railway**

- Root directory `backend`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/api/v1/health`
- A volume at `/data`, so bookings and listings survive restarts. Keep it to one replica, because SQLite is a single file.
- Variables: `DATABASE_URL=sqlite:////data/staybnb.db`, `UPLOAD_DIR=/data/uploads`, `COOKIE_SECURE=true`, `FRONTEND_ORIGIN` (the Vercel address), and the Supabase values from `backend/.env.example`

**Site on Vercel**

- Root directory `frontend`
- Variables: `API_ORIGIN` (the Railway address, starting with `https://` and with nothing after the domain) and the `NEXT_PUBLIC_` values from `frontend/.env.example`. They're read at build time, so redeploy after changing them.

**Supabase:** set the Site URL to the Vercel address, and add its `/auth/callback` and `/auth/reset` addresses as redirect URLs.
