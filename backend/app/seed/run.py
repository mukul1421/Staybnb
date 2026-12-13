"""Builds the demo database. Safe to run repeatedly: it stops if users exist.

Run by the API on first boot, or by hand:
    python -m app.seed.run            seed if empty
    python -m app.seed.run --reset    drop everything and seed again

Randomness is seeded, so every run gives the same listings and reviews. Dates
are relative to today, so the demo never goes stale.
"""
import random
import sys
from collections.abc import Iterator
from datetime import date, datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.db import Base, SessionLocal, engine
from app.models import (
    Amenity, Booking, BookingEvent, CalendarBlock, Category, Conversation, Listing, ListingPhoto,
    ListingRoom, Message, Payment, Review, User, Wishlist, WishlistItem,
)
from app.models.booking import REVIEW_CATEGORIES
from app.seed import catalog, photos
from app.services import ratings, stays
from app.services.messages import set_read

REVIEW_WINDOW = timedelta(days=14)
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
PRIVATE_POOL = {"Villa"}
NO_MAINS = {"Tent"}

# Chance of each overall score, by host quality.
SCORE_WEIGHTS = {"top": {5: 96, 4: 4}, "good": {5: 72, 4: 25, 3: 3}, "mixed": {5: 50, 4: 38, 3: 12}}
REVIEW_COUNTS = {"top": (9, 15), "good": (3, 10), "mixed": (1, 7), "new": (0, 0)}


class Seeder:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.rng = random.Random(42)
        self.now = utcnow()
        self.today = self.now.date()
        self.quality: dict[int, str] = {}  # host id -> review quality
        self.hosts: list[User] = []
        self.guests: list[User] = []
        self.listings: list[Listing] = []

    def run(self) -> None:
        self.add_lookups()
        self.add_people()
        self.add_listings()
        for listing in self.listings:
            self.add_past_stays(listing)
            self.add_future_stays(listing)
        self.add_demo_bookings()
        self.db.flush()
        self.add_host_reviews()
        self.add_conversations()
        self.add_wishlist()
        self.db.flush()
        for listing in self.listings:
            ratings.refresh_listing(self.db, listing)
        self.db.flush()
        for host in self.hosts:
            ratings.refresh_host(self.db, host)
        self.db.commit()

    # --- lookups and people -------------------------------------------------

    def add_lookups(self) -> None:
        self.amenities = {
            name: Amenity(name=name, group=group, icon_key=icon)
            for group, entries in catalog.AMENITIES.items()
            for name, icon in entries
        }
        self.categories = {
            slug: Category(slug=slug, label=label) for slug, label in catalog.CATEGORIES
        }
        self.db.add_all([*self.amenities.values(), *self.categories.values()])

    def add_people(self) -> None:
        for number, host in enumerate(catalog.HOSTS):
            since = self.now - timedelta(days=365 * host.years + 20)
            self.hosts.append(
                User(
                    name=host.name, email=host.email, bio=host.bio, languages=host.languages,
                    avatar_url=f"https://i.pravatar.cc/200?u=staybnb-host-{number}",
                    is_host=True, host_since=since, created_at=since,
                )
            )
        for number, name in enumerate(catalog.GUESTS):
            email = f"{name.lower().replace(' ', '.')}@example.com"
            self.guests.append(
                User(
                    name=name, email=catalog.DEMO_GUEST_EMAIL if number == 0 else email,
                    avatar_url=f"https://i.pravatar.cc/200?u=staybnb-guest-{number}",
                    created_at=self.now - timedelta(days=self.rng.randint(400, 2200)),
                )
            )
        self.db.add_all([*self.hosts, *self.guests])
        self.db.flush()
        self.quality = {
            user.id: host.quality for user, host in zip(self.hosts, catalog.HOSTS, strict=True)
        }

    # --- listings -----------------------------------------------------------

    def add_listings(self) -> None:
        covers = {name: self.cycle(ids) for name, ids in photos.COVERS.items()}
        for city in catalog.CITIES:
            for number, place in enumerate(city.places):
                host = self.hosts[city.hosts[number % len(city.hosts)]]
                self.listings.append(
                    self.build_listing(city, place, host, next(covers[place.cover]))
                )
        self.db.add_all(self.listings)
        self.db.flush()

    @staticmethod
    def cycle(ids: list[str]) -> Iterator[str]:
        while True:
            yield from ids

    def build_listing(
        self, city: catalog.City, place: catalog.Place, host: User, cover: str
    ) -> Listing:
        rng = self.rng
        price = place.price * 100
        is_new = self.quality[host.id] == "new"
        beds = place.bedrooms + rng.randint(0, place.bedrooms)
        pets = rng.random() < 0.35
        is_luxe = "luxe" in place.categories.split()
        return Listing(
            host=host,
            title=place.title,
            description=(
                f"{catalog.DESCRIPTIONS[place.cover]}\n\n"
                f"You'll have fresh towels, good coffee and a short guide to our favourite spots "
                f"in {city.name}. {host.name.split()[0]} lives nearby and is a message away if "
                f"you need anything."
            ),
            property_type=place.kind,
            privacy_type=place.privacy,
            status="listed",
            address=f"{rng.randint(2, 180)} {rng.choice(['Garden', 'Temple', 'Hill', 'Lake'])} Lane",
            city=city.name, region=city.region, country=city.country, timezone=city.timezone,
            lat=city.lat + rng.uniform(-0.03, 0.03), lng=city.lng + rng.uniform(-0.03, 0.03),
            neighbourhood_text=city.blurb,
            max_guests=place.bedrooms * 2 + rng.randint(0, 2),
            bedrooms=place.bedrooms, beds=beds,
            bathrooms=max(1, place.bedrooms - rng.randint(0, 1)),
            base_price=price,
            weekend_price=price * 115 // 100 if rng.random() < 0.5 else None,
            cleaning_fee=rng.choice([0, 1, 2, 3]) * price // 10,
            included_guests=place.bedrooms * 2,
            extra_guest_fee=price // 10,
            pet_fee=50_000 if pets else 0,
            pets_allowed=pets,
            weekly_discount_pct=rng.choice([0, 5, 10, 15]),
            monthly_discount_pct=rng.choice([0, 20, 30]),
            new_listing_promo_remaining=3 if is_new else 0,
            min_nights=rng.choice([1, 1, 1, 2, 2, 3]),
            prep_days=rng.choice([0, 0, 0, 1]),
            advance_notice_days=rng.choice([0, 0, 1]),
            check_in_time=time(rng.choice([13, 14, 15])),
            check_out_time=time(rng.choice([10, 11, 12])),
            instant_book=rng.random() < 0.65,
            cancellation_policy=rng.choice(["flexible", "flexible", "moderate", "limited", "firm"]),
            is_luxe=is_luxe,
            house_rules=["No parties or events", "Quiet hours after 10 pm"],
            safety=["Exterior security camera on property"] if rng.random() < 0.3 else [],
            highlights=rng.sample(
                ["Peaceful", "Unique", "Family-friendly", "Stylish", "Central", "Spacious"], 2
            ),
            created_at=self.now - timedelta(days=10 if is_new else 500),
            photos=self.build_photos(city.name, cover),
            rooms=self.build_rooms(place.bedrooms, beds),
            amenities=self.pick_amenities(place, is_luxe),
            categories=[self.categories[slug] for slug in place.categories.split()],
        )

    def build_photos(self, city: str, cover: str) -> list[ListingPhoto]:
        rng = self.rng
        ids = [
            cover, *rng.sample(photos.BEDROOM, 3), *rng.sample(photos.LIVING, 3),
            rng.choice(photos.KITCHEN), rng.choice(photos.BATHROOM),
        ]
        if view := photos.CITY_VIEWS.get(city):
            ids.append(view)
        unique = list(dict.fromkeys(ids))
        return [ListingPhoto(url=photos.url(i), position=n) for n, i in enumerate(unique)]

    def build_rooms(self, bedrooms: int, beds: int) -> list[ListingRoom]:
        main_beds = ["1 king bed", "1 queen bed", "1 double bed"]
        rooms = [
            ListingRoom(name=f"Bedroom {n + 1}", bed_types=[main_beds[min(n, 2)]])
            for n in range(bedrooms)
        ]
        if extra := beds - bedrooms:
            rooms.append(
                ListingRoom(name="Living room", bed_types=[f"{extra} sofa bed{'s' * (extra > 1)}"])
            )
        return rooms

    def pick_amenities(self, place: catalog.Place, is_luxe: bool) -> list[Amenity]:
        names = {"Wifi", "Hot water", "Smoke alarm", "First aid kit", "Free parking"}
        if place.kind not in NO_MAINS:
            names |= {"Kitchen", "TV", "Hair dryer", "Iron"}
        if place.kind in PRIVATE_POOL or "amazing-pools" in place.categories:
            names.add("Pool")
        if is_luxe:
            names |= {"Hot tub", "Gym", "Air conditioning", "Breakfast"}
        if "skiing" in place.categories or "cabins" in place.categories:
            names |= {"Heating", "Indoor fireplace"}
        optional = [name for name in self.amenities if name not in names | {"Pool"}]
        names |= set(self.rng.sample(optional, self.rng.randint(5, 10)))
        return [amenity for name, amenity in self.amenities.items() if name in names]

    # --- bookings and reviews -----------------------------------------------

    def new_code(self) -> str:
        return "SB" + "".join(self.rng.choices(CODE_ALPHABET, k=8))

    def add_booking(
        self, listing: Listing, guest: User, check_in: date, nights: int, status: str,
        created_at: datetime,
    ) -> Booking:
        """Insert a booking with the same price snapshot the API would store."""
        check_out = check_in + timedelta(days=nights)
        adults = min(listing.max_guests, self.rng.randint(1, 3))
        price = stays.quote_stay(listing, check_in, check_out, adults)
        confirmed = status in ("confirmed", "completed") or status.startswith("cancelled")
        booking = Booking(
            confirmation_code=self.new_code(), listing=listing, guest=guest,
            check_in=check_in, check_out=check_out, adults=adults,
            status=status, instant=listing.instant_book,
            expires_at=None if listing.instant_book else created_at + timedelta(hours=24),
            confirmed_at=created_at if confirmed else None,
            currency=listing.currency, nightly_subtotal=price.nightly_subtotal,
            discount=price.discount, discount_label=price.discount_label,
            cleaning_fee=price.cleaning_fee, extra_guest_fee=price.extra_guest_fee,
            pet_fee=price.pet_fee, service_fee=price.service_fee, taxes=price.taxes,
            total=price.total, host_payout=price.host_payout,
            cancellation_policy=listing.cancellation_policy, created_at=created_at,
        )
        if status.startswith("cancelled"):
            booking.cancelled_at = created_at + timedelta(hours=3)
            booking.refund_amount = price.total
        payment = {
            "pending": "authorized", "declined": "voided", "expired": "voided",
            "cancelled_by_guest": "refunded", "cancelled_by_host": "refunded",
        }.get(status, "captured")
        booking.payments = [
            Payment(status=payment, amount=price.total, method_last4="4242", created_at=created_at)
        ]
        booking.events = [
            BookingEvent(to_status=status, note="Seed data", created_at=created_at)
        ]
        self.db.add(booking)
        return booking

    def add_past_stays(self, listing: Listing) -> None:
        """Walk back from today leaving gaps, so past stays never overlap."""
        quality = self.quality[listing.host_id]
        check_out = self.today - timedelta(days=self.rng.randint(2, 20))
        # guests[0] is the demo guest, whose history is set up by hand below.
        reviewers = self.rng.sample(self.guests[1:], self.rng.randint(*REVIEW_COUNTS[quality]))
        for guest in reviewers:
            nights = max(listing.min_nights, self.rng.randint(2, 5))
            check_in = check_out - timedelta(days=nights)
            created = datetime.combine(check_in, time(9)) - timedelta(days=self.rng.randint(5, 40))
            booking = self.add_booking(listing, guest, check_in, nights, "completed", created)
            self.add_review(booking, quality)
            check_out = check_in - timedelta(days=self.rng.randint(2, 18))

    def add_review(self, booking: Booking, quality: str) -> None:
        rng = self.rng
        weights = SCORE_WEIGHTS[quality]
        overall = rng.choices(list(weights), weights=list(weights.values()))[0]
        names = {
            "host": booking.listing.host.name.split()[0],
            "city": booking.listing.city,
            "kind": booking.listing.property_type.lower(),
        }
        sentences = [
            rng.choice(catalog.REVIEW_OPENERS[overall]),
            *rng.sample(catalog.REVIEW_DETAILS[overall], rng.randint(1, 3)),
            rng.choice(catalog.REVIEW_CLOSERS[overall]),
        ]
        slip = 0.04 if quality == "top" else 0.3  # chance a category scores one lower
        scores = {
            name: max(1, overall - (rng.random() < slip)) for name in REVIEW_CATEGORIES
        }
        left_at = datetime.combine(booking.check_out, time(18)) + timedelta(days=1)
        self.db.add(
            Review(
                booking=booking, listing_id=booking.listing.id, author_id=booking.guest.id,
                author_role="guest", overall=overall, **scores,
                body=" ".join(sentences).format(**names),
                host_reply=(
                    f"Thank you, {booking.guest.name.split()[0]}! You're welcome back any time."
                    if rng.random() < 0.2 else None
                ),
                status="published", published_at=left_at, created_at=left_at,
                window_closes_at=datetime.combine(booking.check_out, time()) + REVIEW_WINDOW,
            )
        )

    def add_host_reviews(self) -> None:
        """Every third reviewed stay has the host's side too, and so do the demo guest's."""
        reviews = self.db.scalars(select(Review).order_by(Review.id)).all()
        for number, review in enumerate(reviews):
            if number % 3 and review.author_id != self.guests[0].id:
                continue
            self.db.add(
                Review(
                    booking=review.booking, listing_id=review.listing_id,
                    author_id=review.booking.listing.host_id, author_role="host",
                    overall=4 if number % 5 == 1 else 5,
                    body=catalog.HOST_REVIEWS[number % len(catalog.HOST_REVIEWS)],
                    status="published", published_at=review.published_at,
                    created_at=review.created_at, window_closes_at=review.window_closes_at,
                )
            )

    def add_future_stays(self, listing: Listing) -> None:
        """A couple of confirmed stays plus the odd host block and price change."""
        start = self.today + timedelta(days=self.rng.randint(8, 25))
        for _ in range(self.rng.randint(0, 2)):
            nights = max(listing.min_nights, self.rng.randint(2, 5))
            guest = self.rng.choice(self.guests[1:])
            created = self.now - timedelta(days=self.rng.randint(1, 20))
            self.add_booking(listing, guest, start, nights, "confirmed", created)
            start += timedelta(days=nights + self.rng.randint(4, 15))
        if self.rng.random() < 0.3:
            listing.calendar.append(
                CalendarBlock(start_date=start, end_date=start + timedelta(days=3))
            )
        if self.rng.random() < 0.3:
            special = start + timedelta(days=10)
            listing.calendar.append(
                CalendarBlock(
                    start_date=special, end_date=special + timedelta(days=4), is_blocked=False,
                    price_override=listing.base_price * 130 // 100,
                )
            )

    def add_demo_bookings(self) -> None:
        """Every booking state, spread over the demo guest and the demo host."""
        me = self.guests[0]
        mine = [x for x in self.listings if x.host_id == self.hosts[0].id]  # demo host
        others = [x for x in self.listings if x.host_id in (self.hosts[1].id, self.hosts[2].id)]
        day, hour = timedelta(days=1), timedelta(hours=1)
        far = self.today + 100 * day  # clear of the generated future stays

        # The demo guest's trips.
        self.add_booking(others[0], me, far, 4, "confirmed", self.now - 3 * day)
        self.add_booking(others[1], me, far + 20 * day, 3, "cancelled_by_guest", self.now - 9 * day)
        long_ago = self.today - 420 * day
        old = self.add_booking(
            others[2], me, long_ago, 3, "completed",
            datetime.combine(long_ago, time(9)) - 15 * day,
        )
        self.add_review(old, "top")

        # Requests need listings that aren't Instant Book.
        requests = [(mine[0], me, 6), (mine[1], self.guests[3], 2)]
        for number, (listing, guest, hours_ago) in enumerate(requests):
            listing.instant_book = False
            start = far + (30 + 10 * number) * day
            booking = self.add_booking(
                listing, guest, start, 3, "pending", self.now - hours_ago * hour
            )
            booking.guest_message = "Hi! We're visiting for a family celebration. Is parking easy?"
        for listing, status in ((mine[2], "declined"), (mine[3], "expired")):
            listing.instant_book = False
            self.add_booking(listing, me, far + 60 * day, 2, status, self.now - 12 * day)

        # One stay in progress, and one just finished that can still be reviewed.
        # New listings have no other stays near today, so these can't overlap.
        fresh = [x for x in self.listings if x.host_id == self.hosts[7].id]
        self.add_booking(
            fresh[0], self.guests[5], self.today - 2 * day, 4, "confirmed", self.now - 8 * day
        )
        self.add_booking(fresh[1], me, self.today - 6 * day, 3, "completed", self.now - 9 * day)
        self.add_current_stay(mine[4])

    def add_conversations(self) -> None:
        """One thread per message sent with a request, plus one the host still has to answer."""
        me, host = self.guests[0], self.hosts[0]
        for booking in self.db.scalars(select(Booking).where(Booking.guest_message != "")):
            self.add_thread(booking.listing, booking.guest, [(booking.guest, booking.guest_message)])
        mine = [x for x in self.listings if x.host_id == host.id]
        self.add_thread(mine[2], me, [
            (me, "Hi Priya! Is there somewhere good for breakfast nearby?"),
            (host, "Hello! Yes, the cafe at the end of the lane opens at 7. Try the parathas."),
            (me, "Perfect, thank you. Would an early check-in around noon work?"),
        ])

    def add_thread(self, listing: Listing, guest: User, lines: list[tuple[User, str]]) -> None:
        conversation = Conversation(listing_id=listing.id, guest_id=guest.id)
        self.db.add(conversation)
        self.db.flush()
        for number, (sender, body) in enumerate(lines):
            sent = self.now - timedelta(minutes=30 * (len(lines) - number))
            message = Message(
                conversation_id=conversation.id, sender_id=sender.id, body=body, created_at=sent
            )
            self.db.add(message)
            self.db.flush()
            set_read(conversation, sender, message.id)

    def add_current_stay(self, listing: Listing) -> None:
        """Past stays end 2+ days ago and future ones start 8+ days out."""
        self.add_booking(
            listing, self.guests[7], self.today - timedelta(days=1), 3, "confirmed",
            self.now - timedelta(days=6),
        )

    def add_wishlist(self) -> None:
        favourites = Wishlist(
            user_id=self.guests[0].id, name="Dream stays", share_token="demo-dream-stays"
        )
        favourites.items = [
            WishlistItem(listing_id=self.listings[n].id, saved_guests=2) for n in (0, 10, 72)
        ]
        self.db.add(favourites)


def seed_if_empty() -> bool:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)) is not None:
            return False
        Seeder(db).run()
        return True


if __name__ == "__main__":
    if "--reset" in sys.argv:
        Base.metadata.drop_all(engine)
    print("Seeded." if seed_if_empty() else "Already seeded; use --reset to start over.")
