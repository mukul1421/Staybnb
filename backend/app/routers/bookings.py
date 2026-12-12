from typing import Literal

from fastapi import APIRouter

from app.routers.deps import CurrentUser, Db
from app.schemas.booking import BookingIn, BookingOut, CancelPreview, ReviewIn
from app.services import bookings

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post("", status_code=201)
def create_booking(data: BookingIn, db: Db, user: CurrentUser) -> BookingOut:
    return bookings.present(bookings.create(db, user, data), user)


@router.get("/me")
def my_bookings(
    db: Db, user: CurrentUser, tab: Literal["upcoming", "past", "cancelled"] = "upcoming"
) -> list[BookingOut]:
    bookings.sync_statuses(db)
    return [bookings.present(b, user) for b in bookings.list_for_guest(db, user, tab)]


@router.get("/{code}")
def get_booking(code: str, db: Db, user: CurrentUser) -> BookingOut:
    bookings.sync_statuses(db)
    return bookings.present(bookings.get_for_guest(db, code, user), user)


@router.get("/{code}/cancel-preview")
def preview_cancel(code: str, db: Db, user: CurrentUser) -> CancelPreview:
    return bookings.cancel_preview(bookings.get_for_guest(db, code, user))


@router.post("/{code}/cancel")
def cancel_booking(code: str, db: Db, user: CurrentUser) -> BookingOut:
    bookings.sync_statuses(db)
    booking = bookings.get_for_guest(db, code, user)
    bookings.cancel_by_guest(db, booking, user)
    return bookings.present(booking, user)


@router.post("/{code}/review", status_code=204)
def review_stay(code: str, data: ReviewIn, db: Db, user: CurrentUser) -> None:
    bookings.sync_statuses(db)
    bookings.add_review(db, bookings.get_for_guest(db, code, user), user, "guest", data)
