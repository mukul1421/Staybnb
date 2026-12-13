"""Keeps the cached rating fields and badges in line with published reviews."""
from datetime import timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.engines.badges import HostStats, is_guest_favorite, is_superhost
from app.models import Booking, Listing, Review, User
from app.models.booking import REVIEW_CATEGORIES

PUBLISHED_GUEST_REVIEW = (Review.status == "published", Review.author_role == "guest")


def category_averages(db: Session, listing_id: int) -> dict[str, float]:
    columns = [func.avg(getattr(Review, name)) for name in REVIEW_CATEGORIES]
    row = db.execute(
        select(*columns).where(Review.listing_id == listing_id, *PUBLISHED_GUEST_REVIEW)
    ).one()
    return {
        name: round(value, 1)
        for name, value in zip(REVIEW_CATEGORIES, row, strict=True)
        if value is not None
    }


def refresh_listing(db: Session, listing: Listing) -> None:
    count, average = db.execute(
        select(func.count(), func.avg(Review.overall)).where(
            Review.listing_id == listing.id, *PUBLISHED_GUEST_REVIEW
        )
    ).one()
    listing.review_count = count
    listing.rating = round(average, 2) if average is not None else None
    listing.is_guest_favorite = is_guest_favorite(
        listing.rating, count, list(category_averages(db, listing.id).values())
    )


def response_rate(db: Session, host: User) -> int | None:
    """Share of the past year's booking requests answered in time, as a percentage.

    Requests expire after 24 hours, so "expired" means the host never answered.
    Open requests and ones the guest withdrew don't count either way.
    """
    answered, missed = db.execute(
        select(
            func.count().filter(or_(Booking.confirmed_at.is_not(None), Booking.status == "declined")),
            func.count().filter(Booking.status == "expired"),
        )
        .join(Listing)
        .where(
            Listing.host_id == host.id, Booking.instant.is_(False),
            Booking.created_at >= utcnow() - timedelta(days=365),
        )
    ).one()
    total = answered + missed
    return answered * 100 // total if total else None


def host_stats(db: Session, host: User) -> HostStats:
    """Figures from the past year, as used by the Superhost rules."""
    since = utcnow().date() - timedelta(days=365)
    bookings = db.execute(
        select(Booking.status, Booking.check_in, Booking.check_out)
        .join(Listing)
        .where(Listing.host_id == host.id, Booking.check_out >= since)
    ).all()
    completed = [b for b in bookings if b.status == "completed"]
    cancelled = sum(b.status == "cancelled_by_host" for b in bookings)
    accepted = cancelled + sum(b.status in ("completed", "confirmed") for b in bookings)
    rating = db.scalar(
        select(func.avg(Review.overall))
        .join(Listing)
        .where(Listing.host_id == host.id, *PUBLISHED_GUEST_REVIEW)
    )
    return HostStats(
        completed_stays=len(completed),
        nights_hosted=sum((b.check_out - b.check_in).days for b in completed),
        rating=round(rating, 2) if rating is not None else None,
        response_rate=response_rate(db, host),
        cancellation_rate=cancelled / accepted if accepted else 0.0,
    )


def refresh_host(db: Session, host: User) -> None:
    host.is_superhost = is_superhost(host_stats(db, host))
