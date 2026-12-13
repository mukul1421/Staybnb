"""Hosting mode. Every route needs a host, and every listing is ownership-checked."""
from datetime import date

from fastapi import APIRouter, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.core.errors import not_found
from app.models import Booking, Listing, Review
from app.repositories import listings as listing_repo
from app.routers.deps import CurrentHost, Db
from app.schemas.booking import BookingOut, DeclineIn, GuestReviewsOut, HostReviewIn, ReplyIn
from app.schemas.host import (
    CalendarDay, CalendarEdit, EarningsOut, HostListingOut, HostReviewListItem, ListingPatch,
    SuperhostProgress, TodayOut, UploadOut,
)
from app.services import bookings, guest_reviews, hosting, ratings, uploads

router = APIRouter(prefix="/host", tags=["host"])

ALL_STATUSES = (
    "pending", "confirmed", "completed", "declined", "expired",
    "cancelled_by_guest", "cancelled_by_host",
)


@router.get("/listings", response_model=list[HostListingOut])
def my_listings(db: Db, host: CurrentHost) -> list[Listing]:
    return listing_repo.owned_by(db, host.id)


@router.post("/listings", response_model=HostListingOut, status_code=201)
def create_listing(data: ListingPatch, db: Db, host: CurrentHost) -> Listing:
    return hosting.create(db, host, data)


@router.get("/listings/{listing_id}", response_model=HostListingOut)
def get_listing(listing_id: int, db: Db, host: CurrentHost) -> Listing:
    return hosting.get_owned(db, listing_id, host)


@router.patch("/listings/{listing_id}", response_model=HostListingOut)
def update_listing(listing_id: int, data: ListingPatch, db: Db, host: CurrentHost) -> Listing:
    listing = hosting.get_owned(db, listing_id, host)
    hosting.update(db, listing, data)
    return listing


@router.delete("/listings/{listing_id}", status_code=204)
def delete_listing(listing_id: int, db: Db, host: CurrentHost) -> None:
    bookings.sync_statuses(db)
    hosting.delete(db, hosting.get_owned(db, listing_id, host))


@router.post("/listings/{listing_id}/publish", response_model=HostListingOut)
def publish_listing(listing_id: int, db: Db, host: CurrentHost) -> Listing:
    listing = hosting.get_owned(db, listing_id, host)
    hosting.publish(db, listing)
    return listing


@router.post("/listings/{listing_id}/unlist", response_model=HostListingOut)
def unlist_listing(listing_id: int, db: Db, host: CurrentHost) -> Listing:
    listing = hosting.get_owned(db, listing_id, host)
    hosting.unlist(db, listing)
    return listing


@router.post("/uploads", status_code=201)
def upload_photo(file: UploadFile, db: Db, host: CurrentHost) -> UploadOut:
    db.commit()  # storing the photo can be slow, so let other writes through
    return UploadOut(url=uploads.save_photo(file.file.read(uploads.MAX_BYTES + 1)))


@router.get("/listings/{listing_id}/calendar")
def get_calendar(
    listing_id: int, start: date, end: date, db: Db, host: CurrentHost
) -> list[CalendarDay]:
    return hosting.calendar(db, hosting.get_owned(db, listing_id, host), start, end)


@router.put("/listings/{listing_id}/calendar", status_code=204)
def edit_calendar(listing_id: int, data: CalendarEdit, db: Db, host: CurrentHost) -> None:
    hosting.edit_calendar(db, hosting.get_owned(db, listing_id, host), data)


@router.get("/today")
def get_today(db: Db, host: CurrentHost) -> TodayOut:
    bookings.sync_statuses(db)
    return hosting.today(db, host)


@router.get("/bookings")
def my_reservations(db: Db, host: CurrentHost) -> list[BookingOut]:
    bookings.sync_statuses(db)
    return [bookings.present(b, host) for b in bookings.list_for_host(db, host, ALL_STATUSES)]


@router.post("/bookings/{code}/accept")
def accept_request(code: str, db: Db, host: CurrentHost) -> BookingOut:
    bookings.sync_statuses(db)
    booking = bookings.get_for_host(db, code, host)
    bookings.accept(db, booking, host)
    return bookings.present(booking, host)


@router.post("/bookings/{code}/decline")
def decline_request(code: str, data: DeclineIn, db: Db, host: CurrentHost) -> BookingOut:
    bookings.sync_statuses(db)
    booking = bookings.get_for_host(db, code, host)
    bookings.decline(db, booking, host, data.reason)
    return bookings.present(booking, host)


@router.post("/bookings/{code}/cancel")
def cancel_reservation(code: str, data: DeclineIn, db: Db, host: CurrentHost) -> BookingOut:
    bookings.sync_statuses(db)
    booking = bookings.get_for_host(db, code, host)
    bookings.cancel_by_host(db, booking, host, data.reason)
    return bookings.present(booking, host)


@router.post("/bookings/{code}/review", status_code=204)
def review_guest(code: str, data: HostReviewIn, db: Db, host: CurrentHost) -> None:
    bookings.sync_statuses(db)
    bookings.add_review(db, bookings.get_for_host(db, code, host), host, "host", data)


@router.get("/bookings/{code}/guest-reviews")
def reviews_of_guest(code: str, db: Db, host: CurrentHost) -> GuestReviewsOut:
    """Only for guests who have booked with this host."""
    return guest_reviews.about(db, bookings.get_for_host(db, code, host).guest_id)


@router.get("/reviews")
def my_reviews(db: Db, host: CurrentHost) -> list[HostReviewListItem]:
    """Published guest reviews across the host's listings, newest first."""
    rows = db.scalars(
        select(Review)
        .join(Listing)
        .where(Listing.host_id == host.id, *ratings.PUBLISHED_GUEST_REVIEW)
        .options(joinedload(Review.author), joinedload(Review.booking).joinedload(Booking.listing))
        .order_by(Review.published_at.desc(), Review.id)
        .limit(100)
    )
    return [
        HostReviewListItem(
            id=r.id, listing_title=r.booking.listing.title, author_name=r.author.name,
            author_avatar=r.author.avatar_url, overall=r.overall, body=r.body,
            private_note=r.private_note, host_reply=r.host_reply,
            published_at=r.published_at or r.created_at,
        )
        for r in rows
    ]


@router.post("/reviews/{review_id}/reply", status_code=204)
def reply_to_review(review_id: int, data: ReplyIn, db: Db, host: CurrentHost) -> None:
    review = db.scalar(
        select(Review)
        .join(Listing)
        .where(Review.id == review_id, Listing.host_id == host.id, *ratings.PUBLISHED_GUEST_REVIEW)
    )
    if review is None:
        raise not_found("Review")
    review.host_reply = data.reply
    db.commit()


@router.get("/earnings")
def get_earnings(db: Db, host: CurrentHost) -> EarningsOut:
    bookings.sync_statuses(db)
    return hosting.earnings(db, host)


@router.get("/superhost-progress")
def get_superhost_progress(db: Db, host: CurrentHost) -> SuperhostProgress:
    return hosting.superhost_progress(db, host)
