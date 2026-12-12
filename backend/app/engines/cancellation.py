"""Refund calculation for guest cancellations. Pure functions.

`accommodation` is everything tied to the nights (discounted nightly price plus
extra-guest and pet fees). The service fee comes back only on a full refund.
Taxes come back in proportion to the refunded accommodation + cleaning fee.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta

from app.engines.pricing import round_div

FULL_REFUND_DAYS = {"flexible": 1, "moderate": 5, "limited": 14, "firm": 30}
HALF_REFUND_POLICIES = ("limited", "firm")
HALF_REFUND_UNTIL_DAYS = 7
GRACE_PERIOD = timedelta(hours=24)
GRACE_MIN_LEAD = timedelta(days=7)


@dataclass(frozen=True)
class PaidAmounts:
    accommodation: int
    cleaning_fee: int
    service_fee: int
    taxes: int

    @property
    def total(self) -> int:
        return self.accommodation + self.cleaning_fee + self.service_fee + self.taxes


@dataclass(frozen=True)
class Refund(PaidAmounts):
    """The part of each paid amount that goes back to the guest."""

    is_full: bool


def full_refund_deadline(policy: str, check_in_at: datetime) -> datetime:
    return check_in_at - timedelta(days=FULL_REFUND_DAYS[policy])


def in_grace_period(now: datetime, confirmed_at: datetime, check_in_at: datetime) -> bool:
    booked_early = check_in_at - confirmed_at >= GRACE_MIN_LEAD
    return booked_early and now <= confirmed_at + GRACE_PERIOD


def late_accommodation_refund(
    policy: str, amount: int, nights: int, now: datetime, check_in_at: datetime
) -> int:
    """Accommodation refund once the full-refund deadline has passed."""
    if policy in HALF_REFUND_POLICIES:
        half_until = check_in_at - timedelta(days=HALF_REFUND_UNTIL_DAYS)
        return round_div(amount, 2) if now < half_until else 0

    nights_stayed = (now - check_in_at).days + 1 if now >= check_in_at else 0
    charged_nights = min(nights, nights_stayed + 1)
    remaining = round_div(amount * (nights - charged_nights), nights)
    return remaining if policy == "flexible" else round_div(remaining, 2)


def calculate_refund(
    policy: str,
    paid: PaidAmounts,
    nights: int,
    now: datetime,
    confirmed_at: datetime,
    check_in_at: datetime,
) -> Refund:
    before_deadline = now <= full_refund_deadline(policy, check_in_at)
    if before_deadline or in_grace_period(now, confirmed_at, check_in_at):
        return Refund(
            paid.accommodation, paid.cleaning_fee, paid.service_fee, paid.taxes, is_full=True
        )

    accommodation = late_accommodation_refund(
        policy, paid.accommodation, nights, now, check_in_at
    )
    # An unused cleaning fee is returned; after check-in the host keeps it.
    cleaning = paid.cleaning_fee if now < check_in_at else 0
    taxable = paid.accommodation + paid.cleaning_fee
    taxes = round_div(paid.taxes * (accommodation + cleaning), taxable) if taxable else 0
    return Refund(accommodation, cleaning, 0, taxes, is_full=False)
