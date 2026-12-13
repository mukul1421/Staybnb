"""Everything a host does with their own listings."""
from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import local_today, utcnow
from app.core.errors import conflict, forbidden, invalid, not_found
from app.engines.badges import superhost_criteria
from app.engines.pricing import nightly_rate, stay_nights
from app.models import Amenity, Booking, CalendarBlock, Category, Listing, ListingPhoto, User
from app.repositories import listings as listing_repo
from app.schemas.host import (
    CalendarDay, CalendarEdit, Criterion, EarningsOut, ListingPatch, MonthEarnings,
    SuperhostProgress, TodayOut,
)
from app.services import bookings, ratings, stays

MIN_PHOTOS = 5
PROMO_BOOKINGS = 3
MAX_CALENDAR_DAYS = 400
ARRIVING_SOON = timedelta(days=7)
NULLABLE_FIELDS = {"weekend_price"}
RELATION_FIELDS = {"photos", "amenity_ids", "category_slugs", "new_listing_promo"}


def get_owned(db: Session, listing_id: int, host: User) -> Listing:
    listing = listing_repo.get(db, listing_id)
    if listing is None:
        raise not_found("Listing")
    if listing.host_id != host.id:
        raise forbidden("This listing belongs to another host.")
    return listing


def create(db: Session, host: User, data: ListingPatch) -> Listing:
    listing = Listing(host_id=host.id, status="draft")
    db.add(listing)
    db.flush()
    apply_patch(db, listing, data)
    db.commit()
    return listing


def update(db: Session, listing: Listing, data: ListingPatch) -> None:
    apply_patch(db, listing, data)
    if listing.status == "listed" and (problems := missing_for_publish(listing)):
        raise invalid("incomplete", f"A live listing needs {', '.join(problems)}.")
    db.commit()


def apply_patch(db: Session, listing: Listing, data: ListingPatch) -> None:
    changes = data.model_dump(exclude_unset=True)
    for name, value in changes.items():
        if name not in RELATION_FIELDS and (value is not None or name in NULLABLE_FIELDS):
            setattr(listing, name, value)
    if data.photos is not None:
        listing.photos = [ListingPhoto(url=url, position=n) for n, url in enumerate(data.photos)]
    if data.amenity_ids is not None:
        listing.amenities = list(
            db.scalars(select(Amenity).where(Amenity.id.in_(data.amenity_ids)))
        )
    if data.category_slugs is not None:
        listing.categories = list(
            db.scalars(select(Category).where(Category.slug.in_(data.category_slugs)))
        )
    if data.new_listing_promo is not None:
        listing.new_listing_promo_remaining = PROMO_BOOKINGS if data.new_listing_promo else 0
    if listing.max_nights < listing.min_nights:
        raise invalid("nights_range", "Maximum nights can't be less than minimum nights.")


def missing_for_publish(listing: Listing) -> list[str]:
    checks = {
        "a title": bool(listing.title.strip()),
        "a description": bool(listing.description.strip()),
        "an address": bool(listing.address.strip() and listing.city and listing.country),
        "a map location": bool(listing.lat or listing.lng),
        f"at least {MIN_PHOTOS} photos": len(listing.photos) >= MIN_PHOTOS,
        "a nightly price": listing.base_price > 0,
    }
    return [label for label, done in checks.items() if not done]


def publish(db: Session, listing: Listing) -> None:
    if problems := missing_for_publish(listing):
        raise invalid("incomplete", f"Before publishing, add {', '.join(problems)}.")
    listing.status = "listed"
    db.commit()


def unlist(db: Session, listing: Listing) -> None:
    if listing.status == "draft":
        raise conflict("not_listed", "This listing hasn't been published yet.")
    listing.status = "unlisted"
    db.commit()


def delete(db: Session, listing: Listing) -> None:
    """Drafts disappear; anything with history is hidden but kept for receipts."""
    open_booking = db.scalar(
        select(Booking.id)
        .where(Booking.listing_id == listing.id, Booking.status.in_(("pending", "confirmed")))
        .limit(1)
    )
    if open_booking:
        raise conflict(
            "has_bookings", "Cancel or complete this listing's reservations before deleting it."
        )
    listing.deleted_at = utcnow()
    listing.status = "unlisted" if listing.status == "listed" else listing.status
    db.commit()


# --- calendar ----------------------------------------------------------------


def calendar(db: Session, listing: Listing, start: date, end: date) -> list[CalendarDay]:
    if not 0 < (end - start).days <= MAX_CALENDAR_DAYS:
        raise invalid("invalid_range", "Choose a shorter date range.")
    terms = stays.pricing_terms(listing)
    blocked = {
        night for block in listing.calendar if block.is_blocked
        for night in stay_nights(block.start_date, block.end_date)
    }
    rows = db.scalars(
        select(Booking).where(
            Booking.listing_id == listing.id,
            Booking.status.in_(("pending", "confirmed", "completed")),
            Booking.check_in < end, Booking.check_out > start,
        )
    )
    booked = {
        night: booking for booking in rows
        for night in stay_nights(booking.check_in, booking.check_out)
    }
    days = []
    for night in stay_nights(start, end):
        booking = booked.get(night)
        days.append(
            CalendarDay(
                day=night, price=nightly_rate(terms, night), is_blocked=night in blocked,
                booking_code=booking.confirmation_code if booking else None,
                guest_name=booking.guest.name if booking else None,
            )
        )
    return days


def edit_calendar(db: Session, listing: Listing, edit: CalendarEdit) -> None:
    """Replace whatever was set on these nights, trimming rows that stick out."""
    if not 0 < (edit.end - edit.start).days <= MAX_CALENDAR_DAYS:
        raise invalid("invalid_range", "Choose a valid date range.")
    if edit.is_blocked and db.scalar(
        select(Booking.id).where(
            Booking.listing_id == listing.id, Booking.status.in_(("pending", "confirmed")),
            Booking.check_in < edit.end, Booking.check_out > edit.start,
        ).limit(1)
    ):
        raise conflict("dates_booked", "Some of those nights are already booked.")

    kept: list[CalendarBlock] = []
    for block in listing.calendar:
        pieces = [(block.start_date, block.end_date)]
        if block.start_date < edit.end and edit.start < block.end_date:
            pieces = [(block.start_date, edit.start), (edit.end, block.end_date)]
        kept += [
            CalendarBlock(
                start_date=first, end_date=last, is_blocked=block.is_blocked,
                price_override=block.price_override,
            )
            for first, last in pieces if first < last
        ]
    if edit.is_blocked or edit.price is not None:
        kept.append(
            CalendarBlock(
                start_date=edit.start, end_date=edit.end, is_blocked=edit.is_blocked,
                price_override=edit.price,
            )
        )
    listing.calendar = kept
    db.commit()


# --- dashboard ---------------------------------------------------------------


def today(db: Session, host: User) -> TodayOut:
    out = TodayOut(pending=[], checking_out=[], hosting=[], arriving_soon=[], upcoming=[])
    for booking in bookings.list_for_host(db, host, ("pending", "confirmed")):
        here = local_today(booking.listing.timezone)
        if booking.status == "pending":
            group = out.pending
        elif booking.check_out == here:
            group = out.checking_out
        elif booking.check_in <= here:
            group = out.hosting
        elif booking.check_in <= here + ARRIVING_SOON:
            group = out.arriving_soon
        else:
            group = out.upcoming
        group.append(bookings.present(booking, host))
    return out


def earnings(db: Session, host: User) -> EarningsOut:
    """Payouts count in the month of check-in. Covers the last six months."""
    this_month = utcnow().date().replace(day=1)
    months = [this_month]
    while len(months) < 6:
        months.append((months[-1] - timedelta(days=1)).replace(day=1))
    totals: dict[date, int] = defaultdict(int)
    upcoming = 0
    for booking in bookings.list_for_host(db, host, ("confirmed", "completed")):
        if booking.status == "confirmed":
            upcoming += booking.host_payout
        totals[booking.check_in.replace(day=1)] += booking.host_payout
    return EarningsOut(
        currency="INR", this_month=totals[this_month], upcoming=upcoming,
        months=[
            MonthEarnings(month=f"{m:%Y-%m}", amount=totals[m]) for m in reversed(months)
        ],
    )


def superhost_progress(db: Session, host: User) -> SuperhostProgress:
    stats = ratings.host_stats(db, host)
    met = superhost_criteria(stats)
    rows = [
        ("rating", "Overall rating", "4.8 or higher",
         f"{stats.rating:.2f}" if stats.rating else "No reviews yet"),
        ("response_rate", "Response rate", "90% or higher",
         "No requests yet" if stats.response_rate is None else f"{stats.response_rate}%"),
        ("stays", "Completed stays", "10 stays, or 100 nights over 3 stays",
         f"{stats.completed_stays} stays, {stats.nights_hosted} nights"),
        ("cancellation_rate", "Cancellation rate", "Less than 1%",
         f"{stats.cancellation_rate:.1%}"),
    ]
    return SuperhostProgress(
        is_superhost=host.is_superhost,
        criteria=[
            Criterion(key=key, label=label, target=target, current=current, met=met[key])
            for key, label, target, current in rows
        ],
    )
