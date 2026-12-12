"""Bridges Listing rows to the pure pricing and availability engines."""
from collections.abc import Iterable
from datetime import date

from app.core.config import settings
from app.engines.availability import DateRange, StayRules, busy_ranges
from app.engines.pricing import FeeRates, PricingTerms, Quote, quote, stay_nights
from app.models import Listing

RATES = FeeRates(settings.service_fee_pct, settings.tax_pct, settings.host_fee_pct)


def pricing_terms(listing: Listing) -> PricingTerms:
    overrides = {
        night: block.price_override
        for block in listing.calendar
        if block.price_override is not None
        for night in stay_nights(block.start_date, block.end_date)
    }
    return PricingTerms(
        base_price=listing.base_price,
        weekend_price=listing.weekend_price,
        cleaning_fee=listing.cleaning_fee,
        extra_guest_fee=listing.extra_guest_fee,
        included_guests=listing.included_guests,
        pet_fee=listing.pet_fee,
        weekly_discount_pct=listing.weekly_discount_pct,
        monthly_discount_pct=listing.monthly_discount_pct,
        promo_remaining=listing.new_listing_promo_remaining,
        overrides=overrides,
    )


def stay_rules(listing: Listing) -> StayRules:
    return StayRules(
        max_guests=listing.max_guests,
        pets_allowed=listing.pets_allowed,
        min_nights=listing.min_nights,
        max_nights=listing.max_nights,
        advance_notice_days=listing.advance_notice_days,
        window_months=listing.window_months,
    )


def busy(listing: Listing, booked: Iterable[DateRange]) -> list[DateRange]:
    blocks = [DateRange(b.start_date, b.end_date) for b in listing.calendar if b.is_blocked]
    return busy_ranges(booked, blocks, listing.prep_days)


def quote_stay(
    listing: Listing, check_in: date, check_out: date, guests: int = 1, pets: int = 0
) -> Quote:
    return quote(pricing_terms(listing), check_in, check_out, guests, pets, RATES)
