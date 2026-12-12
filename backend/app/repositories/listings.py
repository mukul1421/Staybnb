"""Listing queries."""
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Amenity, Category, Listing, User
from app.schemas.listing import PlaceOut, SearchParams

PUBLIC = (Listing.status == "listed", Listing.deleted_at.is_(None))
CARD_LOADS = (
    selectinload(Listing.photos), selectinload(Listing.calendar), joinedload(Listing.host),
)
FREE_CANCELLATION_POLICIES = ("flexible", "moderate")


def get(db: Session, listing_id: int) -> Listing | None:
    return db.scalar(
        select(Listing).where(Listing.id == listing_id, Listing.deleted_at.is_(None))
    )


def get_many(db: Session, listing_ids: list[int]) -> list[Listing]:
    return list(db.scalars(select(Listing).where(Listing.id.in_(listing_ids)).options(*CARD_LOADS)))


def owned_by(db: Session, host_id: int) -> list[Listing]:
    return list(
        db.scalars(
            select(Listing)
            .where(Listing.host_id == host_id, Listing.deleted_at.is_(None))
            .options(*CARD_LOADS, selectinload(Listing.amenities))
            .order_by(Listing.created_at.desc(), Listing.id.desc())
        )
    )


def _escape_like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _by_location(query: Select[tuple[Listing]], location: str) -> Select[tuple[Listing]]:
    """Every comma-separated part must match somewhere, e.g. "Goa, India"."""
    for part in filter(None, (p.strip() for p in location.split(","))):
        pattern = f"%{_escape_like(part)}%"
        query = query.where(
            or_(
                *(
                    column.ilike(pattern, escape="\\")
                    for column in (Listing.city, Listing.region, Listing.country)
                )
            )
        )
    return query


def search(db: Session, params: SearchParams) -> list[Listing]:
    """Everything SQL can decide. Dates and prices are checked by the service."""
    query = select(Listing).where(*PUBLIC).options(*CARD_LOADS)
    query = _by_location(query, params.location)
    query = query.where(
        Listing.max_guests >= params.guests,
        Listing.bedrooms >= params.bedrooms,
        Listing.beds >= params.beds,
        Listing.bathrooms >= params.bathrooms,
    )
    if params.category:
        query = query.where(Listing.categories.any(Category.slug == params.category))
    if params.type_of_place:
        query = query.where(Listing.privacy_type == params.type_of_place)
    if params.property_types:
        query = query.where(Listing.property_type.in_(params.property_types))
    for amenity_id in params.amenities:  # must have all of them
        query = query.where(Listing.amenities.any(Amenity.id == amenity_id))
    if params.self_check_in:
        query = query.where(Listing.amenities.any(Amenity.name == "Self check-in"))
    if params.instant_book:
        query = query.where(Listing.instant_book)
    if params.free_cancellation:
        query = query.where(Listing.cancellation_policy.in_(FREE_CANCELLATION_POLICIES))
    if params.allows_pets or params.pets:
        query = query.where(Listing.pets_allowed)
    if params.guest_favorite:
        query = query.where(Listing.is_guest_favorite)
    if params.superhost:
        query = query.where(Listing.host.has(User.is_superhost))
    if params.luxe:
        query = query.where(Listing.is_luxe)
    if params.north is not None and params.south is not None:
        query = query.where(Listing.lat.between(params.south, params.north))
    if params.east is not None and params.west is not None:
        query = query.where(Listing.lng.between(params.west, params.east))
    listings = list(db.scalars(query))
    if params.host_languages:  # JSON column, so matched here
        wanted = set(params.host_languages)
        listings = [x for x in listings if wanted & set(x.host.languages)]
    return listings


def places(db: Session, text: str) -> list[PlaceOut]:
    count = func.count()
    query = (
        select(Listing.city, Listing.region, Listing.country, count)
        .where(*PUBLIC)
        .group_by(Listing.city, Listing.region, Listing.country)
        .order_by(count.desc(), Listing.city)
        .limit(10)
    )
    if text.strip():
        pattern = f"%{_escape_like(text.strip())}%"
        query = query.where(
            or_(
                Listing.city.ilike(pattern, escape="\\"),
                Listing.region.ilike(pattern, escape="\\"),
                Listing.country.ilike(pattern, escape="\\"),
            )
        )
    return [
        PlaceOut(name=city, region=region, country=country, listing_count=total)
        for city, region, country, total in db.execute(query)
    ]
