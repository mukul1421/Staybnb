"""Public listing pages: detail, availability, live quotes, reviews, reports."""
from collections.abc import Sequence
from typing import Literal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.clock import local_today, utcnow
from app.core.errors import not_found
from app.engines.availability import DateRange, add_months, check_stay
from app.engines.badges import MIN_REVIEWS_FOR_RATING
from app.models import Listing, ListingReport, Review, User
from app.repositories import bookings as booking_repo
from app.repositories import listings as listing_repo
from app.schemas.listing import (
    AvailabilityOut, BusyRange, HostOut, ListingDetail, PriceOut, QuoteOut, ReviewOut, ReviewPage,
)
from app.services import ratings, search, stays

ReviewSort = Literal["recent", "highest", "lowest"]
REVIEW_ORDER = {
    "recent": (Review.published_at.desc(),),
    "highest": (Review.overall.desc(), Review.published_at.desc()),
    "lowest": (Review.overall.asc(), Review.published_at.desc()),
}


def get_public(db: Session, listing_id: int, viewer: User | None = None) -> Listing:
    """A live listing. Hosts can also preview their own drafts."""
    listing = listing_repo.get(db, listing_id)
    is_owner = viewer is not None and listing is not None and listing.host_id == viewer.id
    if listing is None or (listing.status != "listed" and not is_owner):
        raise not_found("Listing")
    return listing


def host_card(db: Session, host: User) -> HostOut:
    total, average = db.execute(
        select(func.count(), func.avg(Review.overall))
        .join(Listing)
        .where(Listing.host_id == host.id, *ratings.PUBLISHED_GUEST_REVIEW)
    ).one()
    since = host.host_since or host.created_at
    return HostOut(
        id=host.id, name=host.name, avatar_url=host.avatar_url, bio=host.bio,
        languages=host.languages, is_superhost=host.is_superhost,
        years_hosting=(utcnow() - since).days // 365, response_rate=ratings.response_rate(db, host),
        review_count=total,
        rating=round(average, 2) if total >= MIN_REVIEWS_FOR_RATING else None,
    )


def detail(db: Session, listing: Listing) -> ListingDetail:
    card = search.cards_for(db, [listing])[0].model_dump()
    card["photos"] = [photo.url for photo in listing.photos]
    counts: Sequence[tuple[int, int]] = db.execute(
        select(Review.overall, func.count())
        .where(Review.listing_id == listing.id, *ratings.PUBLISHED_GUEST_REVIEW)
        .group_by(Review.overall)
    ).tuples().all()
    return ListingDetail(
        **card,
        description=listing.description, neighbourhood_text=listing.neighbourhood_text,
        bathrooms=listing.bathrooms, included_guests=listing.included_guests,
        min_nights=listing.min_nights, max_nights=listing.max_nights,
        instant_book=listing.instant_book, cancellation_policy=listing.cancellation_policy,
        check_in_time=listing.check_in_time, check_out_time=listing.check_out_time,
        pets_allowed=listing.pets_allowed, house_rules=listing.house_rules,
        safety=listing.safety, highlights=listing.highlights,
        rooms=listing.rooms, amenities=listing.amenities,
        category_averages=ratings.category_averages(db, listing.id),
        rating_counts=dict(counts),
        host=host_card(db, listing.host),
    )


def _busy(db: Session, listing: Listing) -> list[DateRange]:
    booked = booking_repo.booked_ranges(db, [listing.id], utcnow())
    return stays.busy(listing, booked[listing.id])


def availability(db: Session, listing: Listing) -> AvailabilityOut:
    today = local_today(listing.timezone)
    return AvailabilityOut(
        first_date=today,
        last_date=add_months(today, listing.window_months),
        min_nights=listing.min_nights,
        max_nights=listing.max_nights,
        busy=[
            BusyRange.model_validate(taken)
            for taken in sorted(_busy(db, listing), key=lambda r: r.start)
            if taken.end > today
        ],
    )


def live_quote(
    db: Session, listing: Listing, stay: DateRange, guests: int, pets: int
) -> QuoteOut:
    today = local_today(listing.timezone)
    error = check_stay(
        stay, stays.stay_rules(listing), today, guests, pets, _busy(db, listing)
    )
    if error and error.code == "invalid_range":
        return QuoteOut(price=None, error=error.message, error_code=error.code)
    price = stays.quote_stay(listing, stay.start, stay.end, guests, pets)
    return QuoteOut(
        price=PriceOut.model_validate(price),
        error=error.message if error else None,
        error_code=error.code if error else None,
    )


def reviews(
    db: Session, listing_id: int, sort: ReviewSort, text: str, page: int, page_size: int
) -> ReviewPage:
    where = [Review.listing_id == listing_id, *ratings.PUBLISHED_GUEST_REVIEW]
    if text.strip():
        where.append(Review.body.icontains(text.strip(), autoescape=True))
    total = db.scalar(select(func.count()).select_from(Review).where(*where)) or 0
    rows = db.scalars(
        select(Review)
        .where(*where)
        .options(joinedload(Review.author), joinedload(Review.booking))
        .order_by(*REVIEW_ORDER[sort], Review.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = [
        ReviewOut(
            id=r.id, author_name=r.author.name.split()[0], author_avatar=r.author.avatar_url,
            author_since=r.author.created_at, overall=r.overall, body=r.body,
            host_reply=r.host_reply, nights=(r.booking.check_out - r.booking.check_in).days,
            published_at=r.published_at or r.created_at,
        )
        for r in rows
    ]
    return ReviewPage(items=items, total=total)


def report(db: Session, listing: Listing, reporter: User, reason: str) -> None:
    """One report per person per listing; reporting again updates the reason."""
    existing = db.scalar(
        select(ListingReport).where(
            ListingReport.listing_id == listing.id, ListingReport.reporter_id == reporter.id
        )
    )
    if existing:
        existing.reason = reason
    else:
        db.add(ListingReport(listing_id=listing.id, reporter_id=reporter.id, reason=reason))
    db.commit()
