# Architecture notes

The main design decisions and their trade-offs.

## How do you stop double bookings?

The check ("are these dates free?") and the insert must happen as one step.

SQLite allows one writer at a time, and `BEGIN IMMEDIATE` takes that write lock at the start of a transaction. `bookings.create` takes the lock, re-reads the listing and its bookings, checks them, then inserts. A second request waits, then sees the first booking and gets a `409`.

Python's SQLite driver normally delays `BEGIN` until the first write, which would leave a gap between check and insert. So `core/db.py` turns that off and issues `BEGIN` itself. Every request except `GET` starts this way, because SQLite can't upgrade a read transaction after someone else has written.

`tests/test_booking_api.py` sends 8 simultaneous requests for the same dates and expects one `201` and seven `409`s.

**On PostgreSQL** I'd use an exclusion constraint on the listing and date range, so the database itself refuses overlaps.

## Why half-open date ranges?

A stay is `[check_in, check_out)`: the checkout day isn't included. Two ranges overlap when `a.start < b.end and b.start < a.end`. Same-day turnover then works without special cases, and the number of nights is a subtraction.

## Why separate engines?

`engines/` holds the rules: pricing, availability, refunds, badges, ranking. They're plain functions with no database or clock. That makes them quick to test, and lets the same code price a search result, a quote and a booking, so the numbers always agree.

Services load data, call engines and save. Routers only deal with HTTP.

## How does a booking change status?

All changes go through `transition()` in `services/bookings.py`. A table says which moves are allowed, so nothing can go from declined to confirmed. Each change also writes a `booking_events` row and a notification.

```
pending ──> confirmed ──> completed
   ├──> declined   └──> cancelled_by_guest / cancelled_by_host
   ├──> expired
   └──> cancelled_by_guest
```

Requests expire and stays complete as time passes. `sync_statuses` applies anything that's due. It runs before booking reads, so users never see stale data, and every 5 minutes so it happens without traffic too. A job queue would be too much for this size.

## Why copy prices into the booking?

Hosts change prices and policies. A receipt must show what the guest agreed to, so the booking keeps every price line and the policy. Payments are append-only: a refund is a new row, never an edit.

Money is in whole paise because decimals like 0.1 aren't exact in floating point.

## What if the price changes during checkout?

The browser sends the total it showed. The API prices the stay again under the lock, and if the two differ it books nothing and answers `409 price_changed`. The page then loads the new total and the guest decides. The browser's number is only compared, never used as the price.

## How are repeated requests limited?

`core/limits.py` remembers the times of each person's recent actions and refuses the 31st within a minute with a `429`. Sign-ins are counted by address and messages by user. The check for sign-ins runs before the database is touched.

The counts live in memory, so they reset on restart and only work with one server, which SQLite requires anyway. With more servers I'd keep them in Redis. The address comes from a header the proxy sets, which a determined attacker could fake. Passwords are checked by Supabase, which has its own limits.

## How does login work?

Logging in creates a random token. The browser gets it in an `httpOnly` cookie, which JavaScript can't read. The database only stores its SHA-256 hash, so a leaked database can't be used to log in. Logging out deletes the row, which a JWT couldn't do as simply.

Supabase handles proving who someone is (Google, GitHub or a password), and our API handles the session:

1. The browser signs in with Supabase and gets an access token.
2. It sends the token to `POST /auth/supabase`.
3. The API asks Supabase who the token belongs to. It never trusts a name or email sent by the browser, and it refuses unconfirmed emails.
4. It finds or creates the user with that email, then issues our usual cookie. The Supabase session is removed from the browser.

So the rest of the app has one kind of session, however people sign in. Social login uses PKCE: the code in the redirect is useless without a secret kept by the browser that started it.

Without Supabase settings, an email address is enough. Once they're set, that shortcut only works for the two demo accounts, because otherwise anyone who knew an email could take over the account.

The request to Supabase can be slow, and SQLite allows one writer at a time. The endpoint therefore ends its transaction before calling Supabase and starts a new one afterwards. Photo uploads do the same.

The browser only calls `/api` on the site's own address, and Next.js forwards it to FastAPI. The cookie is then first-party, so browsers that block third-party cookies aren't a problem. `SameSite=Lax` stops other sites from sending it with their own POST requests.

## Who can see what?

The server decides. Host routes load the listing through `get_owned`, which checks the owner. Trips are checked against the guest. The street address is only sent once a booking is confirmed. Login screens in the frontend are for convenience, not security.

## How do messages work?

A conversation belongs to one guest and one listing, with a unique constraint on the pair. Each side stores the id of the last message they've read. Unread means "newer than that, and not mine", so there's no read flag on every message.

The browser asks for new messages every 4 seconds while a conversation is open, and stops when the tab is hidden. Polling is simple and works on any host. WebSockets would be faster, but they need long-lived connections and a way to reach users on other servers.

People outside a conversation get "not found" rather than "forbidden", so they can't discover which ones exist.

## How does search work?

SQL narrows by place, capacity, price, amenities and map area, and removes listings with clashing bookings. Python then prices each match and applies the total-price filter, because totals depend on weekends, discounts and fees.

That's fine for hundreds of listings. For many thousands I'd store a price per night per listing and filter in SQL, or use a search engine.

Order comes from a score of rating, popularity, guest favourite status and price against the median (`engines/ranking.py`).

## Why store ratings on the listing?

Search reads ratings constantly, but they only change when a review is published. They're recalculated then, so search doesn't have to average every review.

A host's response rate isn't stored, because only one host is shown at a time. It's counted from their bookings when needed. The old `users.response_rate` column is unused, and is the kind of thing migrations would let me drop.

## Frontend choices

- **Search lives in the URL.** Refresh, Back and shared links all work, and there's no second copy to keep in step.
- **TanStack Query holds server data; Zustand holds small UI state** such as toasts and the login window.
- **Saving a wishlist is optimistic.** The heart fills at once and goes back if the request fails. Booking isn't: it waits for the server.
- **Booking while logged out** opens the login window, then carries on. The action is kept in the store and runs after login.
- **The wizard and the editor share field components** (`hosting/fields`). The wizard saves at every step, and `useListingForm` sends only what changed.
- **Modals use the browser's `<dialog>`**, which handles focus, Esc and the backdrop.
- **Photos use `<img>`, not `next/image`.** Hosts can paste a link to any site, and the image optimiser would then have to fetch any address. Unsplash already resizes. Cards load one photo each until someone interacts.
- **The map loads only in the browser**, because Leaflet needs `window`.

## How does dark mode work?

Components use named colours such as `bg-surface` and `text-ink`, which are CSS variables. `data-theme="dark"` on `<html>` swaps their values, so components don't need dark versions of their classes. A tiny script in `<head>` applies the saved theme before the first paint, which avoids a white flash. Map tiles are light images, so a CSS filter darkens them.

## How does the header animate?

The large search bar and the small pill are both on the page. Scrolling past 30px swaps a set of classes, and CSS transitions do the rest: each one fades while it moves and scales towards the other's position, so they look like one object changing size. The hidden one is `invisible`, so keyboards and screen readers skip it. The header sits above a spacer of fixed height, so shrinking it never makes the page jump.

Sections that rise as you scroll use CSS view timelines, with no JavaScript. Browsers that don't support them show the content normally.

## Uploads

The server checks the first bytes of the file, not its name, allows JPG, PNG and WebP up to 5 MB, and picks a random filename. This blocks disguised files and path tricks. They go to a Supabase Storage bucket when its secret key is set, otherwise to local disk. The key stays on the server.

## What I'd do next

1. PostgreSQL with an exclusion constraint, and Alembic migrations. Tables are currently made by `create_all`, which can't change an existing one.
2. Browser tests in CI. The main guest and host journeys were checked with Playwright scripts during development, but those aren't in the repository.
