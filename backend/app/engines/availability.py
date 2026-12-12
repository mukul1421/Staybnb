"""Stay validation over half-open ranges [start, end). Pure functions."""
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, timedelta

DATES_TAKEN = "Those dates are no longer available."


@dataclass(frozen=True)
class DateRange:
    start: date
    end: date

    def overlaps(self, other: "DateRange") -> bool:
        """Touching ranges don't overlap, so same-day turnover is allowed."""
        return self.start < other.end and other.start < self.end

    def padded(self, days: int) -> "DateRange":
        pad = timedelta(days=days)
        return DateRange(self.start - pad, self.end + pad)


@dataclass(frozen=True)
class StayRules:
    max_guests: int
    pets_allowed: bool = False
    min_nights: int = 1
    max_nights: int = 365
    advance_notice_days: int = 0
    window_months: int = 12


@dataclass(frozen=True)
class StayError:
    code: str
    message: str


def busy_ranges(
    bookings: Iterable[DateRange], blocks: Iterable[DateRange], prep_days: int
) -> list[DateRange]:
    """Bookings get the host's preparation buffer on both sides; blocks don't."""
    return [booking.padded(prep_days) for booking in bookings] + list(blocks)


def add_months(day: date, months: int) -> date:
    """Same day N months on, clamped to the end of a shorter month."""
    index = day.year * 12 + day.month - 1 + months
    first = date(index // 12, index % 12 + 1, 1)
    next_first = date((index + 1) // 12, (index + 1) % 12 + 1, 1)
    return min(first + timedelta(days=day.day - 1), next_first - timedelta(days=1))


def is_free(stay: DateRange, busy: Iterable[DateRange]) -> bool:
    return not any(stay.overlaps(taken) for taken in busy)


def check_stay(
    stay: DateRange,
    rules: StayRules,
    today: date,
    guests: int,
    pets: int,
    busy: Iterable[DateRange],
) -> StayError | None:
    """The first rule the stay breaks, in the order the UI explains them."""
    nights = (stay.end - stay.start).days
    if nights < 1:
        return StayError("invalid_range", "Checkout must be after check-in.")
    if stay.start < today:
        return StayError("past_dates", "Check-in can't be in the past.")
    if stay.start < today + timedelta(days=rules.advance_notice_days):
        return StayError(
            "advance_notice",
            f"This host needs at least {rules.advance_notice_days} day(s) notice.",
        )
    if nights < rules.min_nights:
        return StayError("min_nights", f"The minimum stay is {rules.min_nights} nights.")
    if nights > rules.max_nights:
        return StayError("max_nights", f"The maximum stay is {rules.max_nights} nights.")
    if stay.end > add_months(today, rules.window_months):
        return StayError("outside_window", "Those dates aren't open for booking yet.")
    if guests > rules.max_guests:
        return StayError(
            "too_many_guests", f"This place has a maximum of {rules.max_guests} guests."
        )
    if pets > 0 and not rules.pets_allowed:
        return StayError("no_pets", "This place doesn't allow pets.")
    if not is_free(stay, busy):
        return StayError("dates_unavailable", DATES_TAKEN)
    return None


def next_open_stay(
    rules: StayRules, today: date, nights: int, busy: list[DateRange], search_days: int = 120
) -> DateRange | None:
    """Earliest bookable stay of `nights`, used for prices before dates are picked."""
    for offset in range(rules.advance_notice_days + 1, search_days):
        start = today + timedelta(days=offset)
        stay = DateRange(start, start + timedelta(days=nights))
        if check_stay(stay, rules, today, 1, 0, busy) is None:
            return stay
    return None
