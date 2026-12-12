"""Booking queries. No business decisions here beyond "which rows hold dates"."""
from collections import defaultdict
from collections.abc import Collection
from datetime import datetime

from sqlalchemy import ColumnElement, and_, or_, select
from sqlalchemy.orm import Session

from app.engines.availability import DateRange
from app.models import Booking

HOLDS_DATES = ("pending", "confirmed")


def holds_dates(now: datetime) -> ColumnElement[bool]:
    """True for confirmed bookings and for requests that haven't run out of time."""
    return or_(
        Booking.status == "confirmed",
        and_(Booking.status == "pending", Booking.expires_at > now),
    )


def booked_ranges(
    db: Session, listing_ids: Collection[int], now: datetime
) -> dict[int, list[DateRange]]:
    """Booked ranges per listing, loaded in one query for a whole search page."""
    rows = db.execute(
        select(Booking.listing_id, Booking.check_in, Booking.check_out).where(
            Booking.listing_id.in_(listing_ids), holds_dates(now)
        )
    )
    ranges: dict[int, list[DateRange]] = defaultdict(list)
    for listing_id, check_in, check_out in rows:
        ranges[listing_id].append(DateRange(check_in, check_out))
    return ranges
