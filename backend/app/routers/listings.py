from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import select

from app.engines.availability import DateRange
from app.models import Amenity, Category
from app.repositories import listings as listing_repo
from app.routers.deps import CurrentUser, Db, OptionalUser
from app.schemas.listing import (
    AmenityOut, AvailabilityOut, CategoryOut, CountOut, ListingDetail, PlaceOut, QuoteOut,
    ReportIn, ReviewPage, SearchOut, SearchParams,
)
from app.services import listings, search

router = APIRouter(tags=["listings"])
Search = Annotated[SearchParams, Query()]


@router.get("/amenities", response_model=list[AmenityOut])
def amenities(db: Db) -> list[Amenity]:
    return list(db.scalars(select(Amenity).order_by(Amenity.id)))


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Db) -> list[Category]:
    return list(db.scalars(select(Category).order_by(Category.id)))


@router.get("/places")
def places(db: Db, q: str = "") -> list[PlaceOut]:
    return listing_repo.places(db, q)


@router.get("/listings")
def search_listings(params: Search, db: Db) -> SearchOut:
    return search.search(db, params)


@router.get("/listings/count")
def count_listings(params: Search, db: Db) -> CountOut:
    return CountOut(count=search.count(db, params))


@router.get("/listings/{listing_id}")
def get_listing(listing_id: int, db: Db, user: OptionalUser) -> ListingDetail:
    return listings.detail(db, listings.get_public(db, listing_id, user))


@router.get("/listings/{listing_id}/availability")
def get_availability(listing_id: int, db: Db, user: OptionalUser) -> AvailabilityOut:
    return listings.availability(db, listings.get_public(db, listing_id, user))


@router.get("/listings/{listing_id}/price-quote")
def get_quote(
    listing_id: int, checkin: date, checkout: date, db: Db, user: OptionalUser,
    adults: Annotated[int, Query(ge=1, le=16)] = 1,
    children: Annotated[int, Query(ge=0, le=15)] = 0,
    pets: Annotated[int, Query(ge=0, le=5)] = 0,
) -> QuoteOut:
    listing = listings.get_public(db, listing_id, user)
    return listings.live_quote(db, listing, DateRange(checkin, checkout), adults + children, pets)


@router.get("/listings/{listing_id}/reviews")
def get_reviews(
    listing_id: int, db: Db, sort: listings.ReviewSort = "recent", q: str = "",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 6,
) -> ReviewPage:
    return listings.reviews(db, listing_id, sort, q, page, page_size)


@router.post("/listings/{listing_id}/report", status_code=204)
def report_listing(listing_id: int, data: ReportIn, db: Db, user: CurrentUser) -> None:
    listings.report(db, listings.get_public(db, listing_id), user, data.reason)
