"""Booking lifecycle. Every status change goes through `transition`."""
import secrets
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.clock import local_to_utc, local_today, utcnow
from app.core.db import begin_immediate
from app.core.errors import conflict, forbidden, invalid, not_found
from app.engines.availability import DATES_TAKEN, DateRange, check_stay
from app.engines.cancellation import PaidAmounts, Refund, calculate_refund, full_refund_deadline
from app.models import Booking, BookingEvent, Listing, Notification, Payment, Review, User
from app.repositories import bookings as booking_repo
from app.repositories import listings as listing_repo
from app.schemas.booking import BookingIn, BookingOut, CancelPreview, HostReviewIn, ReviewIn
from app.schemas.listing import PriceOut
from app.services import messages, ratings, stays

REQUEST_LIFETIME = timedelta(hours=24)
REVIEW_WINDOW = timedelta(days=14)
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no look-alike characters

ALLOWED: dict[str | None, set[str]] = {
    None: {"pending", "confirmed"},
    "pending": {"confirmed", "declined", "expired", "cancelled_by_guest"},
    "confirmed": {"completed", "cancelled_by_guest", "cancelled_by_host"},
}
# Hosts hear about these, plus new requests and bookings. Guests hear about everything else.
NOTIFY_HOST = {"cancelled_by_guest"}

BOOKING_LOADS = (
    joinedload(Booking.listing).selectinload(Listing.photos),
    joinedload(Booking.listing).joinedload(Listing.host),
    joinedload(Booking.guest),
    selectinload(Booking.payments),
    selectinload(Booking.reviews),
)


# --- time helpers ------------------------------------------------------------


def check_in_at(booking: Booking) -> datetime:
    listing = booking.listing
    return local_to_utc(booking.check_in, listing.check_in_time, listing.timezone)


def check_out_at(booking: Booking) -> datetime:
    listing = booking.listing
    return local_to_utc(booking.check_out, listing.check_out_time, listing.timezone)


# --- state machine -----------------------------------------------------------


def notify(db: Session, user_id: int, kind: str, booking: Booking) -> None:
    payload = {"code": booking.confirmation_code, "listing": booking.listing.title}
    db.add(Notification(user_id=user_id, type=kind, payload=payload))


def transition(
    db: Session, booking: Booking, to: str, actor: User | None = None, note: str = ""
) -> None:
    """Change status, write the audit row and tell the other side."""
    if to not in ALLOWED.get(booking.status, set()):
        raise conflict("invalid_transition", "This reservation can no longer be changed.")
    previous, booking.status = booking.status, to
    actor_id = actor.id if actor else None
    booking.events.append(
        BookingEvent(from_status=previous, to_status=to, actor_id=actor_id, note=note)
    )
    if to == "confirmed":
        booking.confirmed_at = utcnow()
    if to in NOTIFY_HOST or (to in ("pending", "confirmed") and previous is None):
        notify(db, booking.listing.host_id, f"booking_{to}", booking)
    if to not in NOTIFY_HOST:
        notify(db, booking.guest_id, f"booking_{to}", booking)


def record_payment(booking: Booking, status: str, amount: int) -> None:
    """Payments are an append-only ledger; the card never changes."""
    last4 = booking.payments[0].method_last4
    booking.payments.append(Payment(status=status, amount=amount, method_last4=last4))


def release_request(
    db: Session, booking: Booking, to: str, actor: User | None, note: str = ""
) -> None:
    """End a pending request: free the dates, void the hold, give back any promo."""
    transition(db, booking, to, actor, note)
    record_payment(booking, "voided", booking.total)
    if booking.promo_applied:
        booking.listing.new_listing_promo_remaining += 1


def sync_statuses(db: Session) -> None:
    """Apply changes caused by time passing. Cheap when nothing is due.

    Runs before reservations are read and from a periodic sweep, so a missed
    sweep can never show stale state.
    """
    now = utcnow()
    if not (_due_bookings(db, now) or _due_reviews(db, now)):
        return
    begin_immediate(db)  # look again under the write lock, then change rows
    for booking in _due_bookings(db, now):
        if booking.status == "pending":
            release_request(db, booking, "expired", actor=None)
        else:
            transition(db, booking, "completed")
    for review in _due_reviews(db, now):
        publish(db, review)
    db.commit()


def _due_bookings(db: Session, now: datetime) -> list[Booking]:
    tomorrow = now.date() + timedelta(days=1)  # some listings are ahead of UTC
    rows = db.scalars(
        select(Booking)
        .where(
            ((Booking.status == "pending") & (Booking.expires_at <= now))
            | ((Booking.status == "confirmed") & (Booking.check_out <= tomorrow))
        )
        .options(*BOOKING_LOADS)
    )
    return [b for b in rows if b.status == "pending" or check_out_at(b) <= now]


def _due_reviews(db: Session, now: datetime) -> list[Review]:
    hidden = Review.status == "hidden"
    return list(db.scalars(select(Review).where(hidden, Review.window_closes_at <= now)))


# --- creating ----------------------------------------------------------------


def create(db: Session, guest: User, data: BookingIn) -> Booking:
    """Validate and insert while holding SQLite's write lock.

    BEGIN IMMEDIATE lets one writer in at a time, so a second request for the
    same dates waits here and then sees the first booking.
    """
    guest_id = guest.id
    stays_at = DateRange(data.check_in, data.check_out)
    begin_immediate(db)
    listing = listing_repo.get(db, data.listing_id)
    if listing is None or listing.status != "listed":
        raise not_found("Listing")
    if listing.host_id == guest_id:
        raise invalid("own_listing", "You can't book your own listing.")

    now, guests = utcnow(), data.adults + data.children
    booked = booking_repo.booked_ranges(db, [listing.id], now)[listing.id]
    error = check_stay(
        stays_at, stays.stay_rules(listing), local_today(listing.timezone), guests, data.pets,
        stays.busy(listing, booked),
    )
    if error:
        raise (conflict if error.message == DATES_TAKEN else invalid)(error.code, error.message)

    price = stays.quote_stay(listing, data.check_in, data.check_out, guests, data.pets)
    if data.expected_total is not None and data.expected_total != price.total:
        raise conflict(
            "price_changed", "The price just changed. Check the new total, then confirm again."
        )
    booking = Booking(
        confirmation_code="SB" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(8)),
        listing=listing, guest_id=guest_id, check_in=data.check_in, check_out=data.check_out,
        adults=data.adults, children=data.children, infants=data.infants, pets=data.pets,
        instant=listing.instant_book, guest_message=data.message,
        expires_at=None if listing.instant_book else now + REQUEST_LIFETIME,
        currency=listing.currency, nightly_subtotal=price.nightly_subtotal,
        discount=price.discount, discount_label=price.discount_label,
        cleaning_fee=price.cleaning_fee, extra_guest_fee=price.extra_guest_fee,
        pet_fee=price.pet_fee, service_fee=price.service_fee, taxes=price.taxes,
        total=price.total, host_payout=price.host_payout, promo_applied=price.promo_applied,
        cancellation_policy=listing.cancellation_policy,
        payments=[
            Payment(
                status="captured" if listing.instant_book else "authorized",
                amount=price.total, method_last4=data.card_last4,
            )
        ],
    )
    if price.promo_applied:
        listing.new_listing_promo_remaining -= 1
    db.add(booking)
    transition(db, booking, "confirmed" if listing.instant_book else "pending", guest)
    if data.message.strip():
        conversation = messages.open_conversation(db, listing, guest_id)
        messages.add_message(db, conversation, guest, data.message.strip())
    db.commit()
    return booking


# --- reading -----------------------------------------------------------------


def get_by_code(db: Session, code: str) -> Booking:
    booking = db.scalar(
        select(Booking).where(Booking.confirmation_code == code).options(*BOOKING_LOADS)
    )
    if booking is None:
        raise not_found("Reservation")
    return booking


def get_for_guest(db: Session, code: str, guest: User) -> Booking:
    booking = get_by_code(db, code)
    if booking.guest_id != guest.id:
        raise not_found("Reservation")  # don't reveal that the code exists
    return booking


def get_for_host(db: Session, code: str, host: User) -> Booking:
    booking = get_by_code(db, code)
    if booking.listing.host_id != host.id:
        raise forbidden("This reservation belongs to another host.")
    return booking


def list_for_guest(db: Session, guest: User, tab: str) -> list[Booking]:
    statuses = {
        "upcoming": ("pending", "confirmed"),
        "past": ("completed",),
        "cancelled": ("cancelled_by_guest", "cancelled_by_host", "declined", "expired"),
    }[tab]
    order = Booking.check_in.asc() if tab == "upcoming" else Booking.check_in.desc()
    return list(
        db.scalars(
            select(Booking)
            .where(Booking.guest_id == guest.id, Booking.status.in_(statuses))
            .options(*BOOKING_LOADS)
            .order_by(order)
        )
    )


def list_for_host(db: Session, host: User, statuses: tuple[str, ...]) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .join(Listing)
            .where(Listing.host_id == host.id, Booking.status.in_(statuses))
            .options(*BOOKING_LOADS)
            .order_by(Booking.check_in)
        )
    )


def can_review(booking: Booking, role: str) -> bool:
    if booking.status != "completed" or any(r.author_role == role for r in booking.reviews):
        return False
    return utcnow() <= check_out_at(booking) + REVIEW_WINDOW


def present(booking: Booking, viewer: User) -> BookingOut:
    listing = booking.listing
    is_host = listing.host_id == viewer.id
    nights = (booking.check_out - booking.check_in).days
    price = PriceOut(
        nights=nights, nightly_subtotal=booking.nightly_subtotal,
        average_nightly=round(booking.nightly_subtotal / nights), discount=booking.discount,
        discount_label=booking.discount_label, cleaning_fee=booking.cleaning_fee,
        extra_guest_fee=booking.extra_guest_fee, pet_fee=booking.pet_fee,
        service_fee=booking.service_fee, total_before_taxes=booking.total - booking.taxes,
        taxes=booking.taxes, total=booking.total,
    )
    show_address = is_host or booking.status in ("confirmed", "completed")
    return BookingOut(
        id=booking.id, confirmation_code=booking.confirmation_code, status=booking.status,
        instant=booking.instant, check_in=booking.check_in, check_out=booking.check_out,
        check_in_time=listing.check_in_time, check_out_time=listing.check_out_time,
        adults=booking.adults, children=booking.children, infants=booking.infants,
        pets=booking.pets, price=price, currency=booking.currency,
        host_payout=booking.host_payout if is_host else None,
        refund_amount=booking.refund_amount, card_last4=booking.payments[0].method_last4,
        cancellation_policy=booking.cancellation_policy,
        free_cancellation_until=full_refund_deadline(
            booking.cancellation_policy, check_in_at(booking)
        ),
        expires_at=booking.expires_at if booking.status == "pending" else None,
        created_at=booking.created_at, guest_message=booking.guest_message,
        listing_id=listing.id, listing_title=listing.title,
        listing_photo=listing.photos[0].url if listing.photos else None,
        property_type=listing.property_type, city=listing.city, country=listing.country,
        address=listing.address if show_address else None, house_rules=listing.house_rules,
        host_name=listing.host.name, host_avatar=listing.host.avatar_url,
        guest_name=booking.guest.name, guest_avatar=booking.guest.avatar_url,
        can_review=can_review(booking, "host" if is_host else "guest"),
        can_cancel=booking.status in ("pending", "confirmed"),
    )


# --- cancelling --------------------------------------------------------------


def _refund(booking: Booking) -> Refund:
    paid = PaidAmounts(
        accommodation=booking.nightly_subtotal - booking.discount
        + booking.extra_guest_fee + booking.pet_fee,
        cleaning_fee=booking.cleaning_fee,
        service_fee=booking.service_fee,
        taxes=booking.taxes,
    )
    if booking.status == "pending" or booking.confirmed_at is None:
        return Refund(
            paid.accommodation, paid.cleaning_fee, paid.service_fee, paid.taxes, is_full=True
        )
    return calculate_refund(
        booking.cancellation_policy, paid, (booking.check_out - booking.check_in).days,
        utcnow(), booking.confirmed_at, check_in_at(booking),
    )


def cancel_preview(booking: Booking) -> CancelPreview:
    refund = _refund(booking)
    return CancelPreview(
        paid=booking.total, refund=refund.total, is_full=refund.is_full,
        currency=booking.currency,
    )


def cancel_by_guest(db: Session, booking: Booking, guest: User) -> None:
    refund = _refund(booking)
    if booking.status == "pending":
        release_request(db, booking, "cancelled_by_guest", guest)
    else:
        transition(db, booking, "cancelled_by_guest", guest)
        booking.refund_amount = refund.total
        if refund.total:
            record_payment(booking, "refunded", refund.total)
    booking.cancelled_at = utcnow()
    db.commit()


def cancel_by_host(db: Session, booking: Booking, host: User, reason: str) -> None:
    """Hosts can cancel, but guests always get everything back."""
    transition(db, booking, "cancelled_by_host", host, reason)
    booking.refund_amount = booking.total
    booking.cancelled_at = utcnow()
    record_payment(booking, "refunded", booking.total)
    db.commit()


# --- host decisions ----------------------------------------------------------


def accept(db: Session, booking: Booking, host: User) -> None:
    """The dates were held while pending, so no new overlap check is needed."""
    transition(db, booking, "confirmed", host)
    record_payment(booking, "captured", booking.total)
    db.commit()


def decline(db: Session, booking: Booking, host: User, reason: str) -> None:
    release_request(db, booking, "declined", host, reason)
    db.commit()


# --- reviews -----------------------------------------------------------------


def publish(db: Session, review: Review) -> None:
    review.status = "published"
    review.published_at = utcnow()
    db.flush()
    if review.author_role == "guest":
        listing = review.booking.listing
        ratings.refresh_listing(db, listing)
        db.flush()
        ratings.refresh_host(db, listing.host)


def add_review(
    db: Session, booking: Booking, author: User, role: str, data: ReviewIn | HostReviewIn
) -> None:
    """Double-blind: reviews appear once both sides submit or the window closes."""
    if not can_review(booking, role):
        raise conflict("review_closed", "This stay can't be reviewed.")
    booking.reviews.append(
        Review(
            listing_id=booking.listing_id, author_id=author.id, author_role=role,
            window_closes_at=check_out_at(booking) + REVIEW_WINDOW, **data.model_dump(),
        )
    )
    db.flush()
    if len(booking.reviews) == 2:
        for review in booking.reviews:
            publish(db, review)
    db.commit()
