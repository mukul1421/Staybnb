"""Search: SQL narrows the candidates, then dates, price and rank are applied here.

Total price depends on weekends, overrides and discounts, so it can't be
filtered in SQL. Pricing every candidate in Python is fine for hundreds of
listings; a larger catalogue would need a precomputed nightly price table.
"""
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import timedelta
from math import ceil
from statistics import median

from sqlalchemy.orm import Session

from app.core.clock import local_today, utcnow
from app.engines import ranking
from app.engines.availability import DateRange, check_stay, next_open_stay
from app.engines.badges import MIN_REVIEWS_FOR_RATING
from app.engines.pricing import Quote
from app.models import Listing
from app.repositories import bookings as booking_repo
from app.repositories import listings as listing_repo
from app.schemas.listing import (
    HistogramBucket, ListingCard, PriceOut, SearchOut, SearchParams,
)
from app.services import stays

CARD_PHOTOS = 5
DEFAULT_NIGHTS = 2
HISTOGRAM_BUCKETS = 30
MAX_PAGES = 15


@dataclass(frozen=True)
class Match:
    listing: Listing
    stay: DateRange | None
    quote: Quote | None
    price: int  # the figure that price filters compare against


def visible_rating(listing: Listing) -> float | None:
    return listing.rating if listing.review_count >= MIN_REVIEWS_FOR_RATING else None


def build_card(listing: Listing, stay: DateRange | None, quote: Quote | None) -> ListingCard:
    return ListingCard(
        id=listing.id, title=listing.title, property_type=listing.property_type,
        privacy_type=listing.privacy_type, city=listing.city, region=listing.region,
        country=listing.country, lat=round(listing.lat, 3), lng=round(listing.lng, 3),
        photos=[photo.url for photo in listing.photos[:CARD_PHOTOS]],
        rating=visible_rating(listing), review_count=listing.review_count,
        is_guest_favorite=listing.is_guest_favorite, is_superhost=listing.host.is_superhost,
        bedrooms=listing.bedrooms, beds=listing.beds, max_guests=listing.max_guests,
        base_price=listing.base_price, currency=listing.currency,
        check_in=stay.start if stay else None, check_out=stay.end if stay else None,
        price=PriceOut.model_validate(quote) if quote else None,
    )


def next_stay(listing: Listing, booked: Iterable[DateRange]) -> DateRange | None:
    return next_open_stay(
        stays.stay_rules(listing), local_today(listing.timezone),
        max(DEFAULT_NIGHTS, listing.min_nights), stays.busy(listing, booked),
    )


def cards_for(db: Session, listings: list[Listing]) -> list[ListingCard]:
    """Cards priced for each listing's next open stay (wishlists, detail page)."""
    booked = booking_repo.booked_ranges(db, [x.id for x in listings], utcnow())
    cards = []
    for listing in listings:
        stay = next_stay(listing, booked[listing.id])
        quote = stays.quote_stay(listing, stay.start, stay.end) if stay else None
        cards.append(build_card(listing, stay, quote))
    return cards


def _searched_stay(
    listing: Listing, params: SearchParams, booked: list[DateRange]
) -> DateRange | None:
    """The requested dates, or the closest shift within the flexibility allowed."""
    assert params.checkin and params.checkout
    rules, today = stays.stay_rules(listing), local_today(listing.timezone)
    busy = stays.busy(listing, booked)
    for shift in sorted(range(-params.flex_days, params.flex_days + 1), key=abs):
        days = timedelta(days=shift)
        stay = DateRange(params.checkin + days, params.checkout + days)
        if check_stay(stay, rules, today, max(1, params.guests), params.pets, busy) is None:
            return stay
    return None


def _matches(db: Session, params: SearchParams) -> list[Match]:
    """Candidates that can host the stay, before the price filter."""
    listings = listing_repo.search(db, params)
    booked = booking_repo.booked_ranges(db, [x.id for x in listings], utcnow())
    matches = []
    for listing in listings:
        if params.checkin:
            stay = _searched_stay(listing, params, booked[listing.id])
            if stay is None:
                continue
        else:
            stay = next_stay(listing, booked[listing.id])
        quote = (
            stays.quote_stay(listing, stay.start, stay.end, max(1, params.guests), params.pets)
            if stay else None
        )
        price = quote.total_before_taxes if params.checkin and quote else listing.base_price
        matches.append(Match(listing, stay, quote, price))
    return matches


def _in_price_range(match: Match, params: SearchParams) -> bool:
    return (params.min_price is None or match.price >= params.min_price) and (
        params.max_price is None or match.price <= params.max_price
    )


def histogram(prices: list[int]) -> list[HistogramBucket]:
    if not prices:
        return []
    low, high = min(prices), max(prices)
    width = max(1, ceil((high - low + 1) / HISTOGRAM_BUCKETS))
    counts = [0] * HISTOGRAM_BUCKETS
    for price in prices:
        counts[(price - low) // width] += 1
    return [HistogramBucket(start=low + n * width, count=c) for n, c in enumerate(counts)]


def count(db: Session, params: SearchParams) -> int:
    return sum(_in_price_range(match, params) for match in _matches(db, params))


def search(db: Session, params: SearchParams) -> SearchOut:
    candidates = _matches(db, params)
    prices = [match.price for match in candidates]
    matches = [match for match in candidates if _in_price_range(match, params)]
    typical = int(median(prices)) if prices else 0
    matches.sort(
        key=lambda m: (
            -ranking.score(
                visible_rating(m.listing), m.listing.review_count,
                m.listing.is_guest_favorite, m.price, typical,
            ),
            m.listing.id,
        )
    )
    first = (params.page - 1) * params.page_size
    page = matches[first : first + params.page_size]
    return SearchOut(
        items=[build_card(m.listing, m.stay, m.quote) for m in page],
        total_count=len(matches),
        page=params.page,
        page_count=min(MAX_PAGES, ceil(len(matches) / params.page_size)),
        price_min=min(prices, default=0),
        price_max=max(prices, default=0),
        price_histogram=histogram(prices),
    )
