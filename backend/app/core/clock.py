"""Time helpers. Timestamps are stored as naive UTC; dates are listing-local."""
from datetime import UTC, date, datetime, time
from zoneinfo import ZoneInfo


def utcnow() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def local_today(tz: str) -> date:
    return datetime.now(ZoneInfo(tz)).date()


def local_to_utc(day: date, at: time, tz: str) -> datetime:
    """The UTC instant of a wall-clock time at the listing, as naive UTC."""
    return datetime.combine(day, at, ZoneInfo(tz)).astimezone(UTC).replace(tzinfo=None)
