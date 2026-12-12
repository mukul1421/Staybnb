"""Price calculation. Pure: no database, no clock, integers only."""
from dataclasses import dataclass, field
from datetime import date, timedelta

NEW_LISTING_PROMO_PCT = 20
PROMO_LABEL = "New listing promotion"
WEEKEND_DAYS = (4, 5)  # Friday and Saturday nights


@dataclass(frozen=True)
class PricingTerms:
    base_price: int
    weekend_price: int | None = None
    cleaning_fee: int = 0
    extra_guest_fee: int = 0
    included_guests: int = 2
    pet_fee: int = 0
    weekly_discount_pct: int = 0
    monthly_discount_pct: int = 0
    promo_remaining: int = 0
    overrides: dict[date, int] = field(default_factory=dict)


@dataclass(frozen=True)
class FeeRates:
    service_pct: int = 14
    tax_pct: int = 12
    host_pct: int = 3


DEFAULT_RATES = FeeRates()


@dataclass(frozen=True)
class Quote:
    nights: int
    nightly_subtotal: int
    discount: int
    discount_label: str
    cleaning_fee: int
    extra_guest_fee: int
    pet_fee: int
    service_fee: int
    total_before_taxes: int
    taxes: int
    total: int
    host_payout: int

    @property
    def average_nightly(self) -> int:
        return round_div(self.nightly_subtotal, self.nights)

    @property
    def promo_applied(self) -> bool:
        return self.discount_label == PROMO_LABEL


def round_div(numerator: int, denominator: int) -> int:
    """Integer division, rounding halves up."""
    return (2 * numerator + denominator) // (2 * denominator)


def percent(amount: int, pct: int) -> int:
    return round_div(amount * pct, 100)


def stay_nights(check_in: date, check_out: date) -> list[date]:
    return [check_in + timedelta(days=i) for i in range((check_out - check_in).days)]


def nightly_rate(terms: PricingTerms, night: date) -> int:
    if night in terms.overrides:
        return terms.overrides[night]
    if terms.weekend_price is not None and night.weekday() in WEEKEND_DAYS:
        return terms.weekend_price
    return terms.base_price


def pick_discount(terms: PricingTerms, nights: int) -> tuple[int, str]:
    """Only one discount applies. Monthly is checked before weekly because
    every 28-night stay is also a 7-night stay."""
    if terms.promo_remaining > 0:
        return NEW_LISTING_PROMO_PCT, PROMO_LABEL
    if nights >= 28 and terms.monthly_discount_pct:
        return terms.monthly_discount_pct, "Monthly stay discount"
    if nights >= 7 and terms.weekly_discount_pct:
        return terms.weekly_discount_pct, "Weekly stay discount"
    return 0, ""


def quote(
    terms: PricingTerms,
    check_in: date,
    check_out: date,
    guests: int = 1,
    pets: int = 0,
    rates: FeeRates = DEFAULT_RATES,
) -> Quote:
    """`guests` is adults + children; infants never affect the price."""
    nights = stay_nights(check_in, check_out)
    if not nights:
        raise ValueError("check_out must be after check_in")

    subtotal = sum(nightly_rate(terms, night) for night in nights)
    pct, label = pick_discount(terms, len(nights))
    discount = percent(subtotal, pct)
    extra_guests = max(0, guests - terms.included_guests)
    extra_guest_fee = extra_guests * terms.extra_guest_fee * len(nights)
    pet_fee = terms.pet_fee if pets > 0 else 0

    host_revenue = subtotal - discount + terms.cleaning_fee + extra_guest_fee + pet_fee
    service_fee = percent(host_revenue, rates.service_pct)
    before_taxes = host_revenue + service_fee
    taxes = percent(before_taxes, rates.tax_pct)
    return Quote(
        nights=len(nights),
        nightly_subtotal=subtotal,
        discount=discount,
        discount_label=label,
        cleaning_fee=terms.cleaning_fee,
        extra_guest_fee=extra_guest_fee,
        pet_fee=pet_fee,
        service_fee=service_fee,
        total_before_taxes=before_taxes,
        taxes=taxes,
        total=before_taxes + taxes,
        host_payout=host_revenue - percent(subtotal - discount, rates.host_pct),
    )
