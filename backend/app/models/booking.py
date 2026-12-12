from datetime import date, datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.clock import utcnow
from app.core.db import Base
from app.models.listing import Listing
from app.models.user import User

REVIEW_CATEGORIES = (
    "cleanliness", "accuracy", "check_in", "communication", "location", "value",
)


class Booking(Base):
    """A stay over [check_in, check_out).

    Prices and policy are copied from the listing at booking time, so later
    edits by the host never change what a guest agreed to.
    """

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("check_out > check_in", name="ck_booking_range"),
        CheckConstraint("adults >= 1", name="ck_booking_adults"),
        CheckConstraint(
            "status IN ('pending','confirmed','declined','expired',"
            "'cancelled_by_guest','cancelled_by_host','completed')",
            name="ck_booking_status",
        ),
        Index("ix_bookings_listing_dates", "listing_id", "check_in", "check_out"),
        Index("ix_bookings_status_expires", "status", "expires_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    confirmation_code: Mapped[str] = mapped_column(String(10), unique=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id"))
    guest_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    check_in: Mapped[date]
    check_out: Mapped[date]
    adults: Mapped[int] = mapped_column(default=1)
    children: Mapped[int] = mapped_column(default=0)
    infants: Mapped[int] = mapped_column(default=0)
    pets: Mapped[int] = mapped_column(default=0)

    status: Mapped[str] = mapped_column(String(20))
    instant: Mapped[bool]
    expires_at: Mapped[datetime | None]
    confirmed_at: Mapped[datetime | None]
    cancelled_at: Mapped[datetime | None]
    guest_message: Mapped[str] = mapped_column(default="")

    currency: Mapped[str] = mapped_column(String(3), default="INR")
    nightly_subtotal: Mapped[int]
    discount: Mapped[int] = mapped_column(default=0)
    discount_label: Mapped[str] = mapped_column(default="")
    cleaning_fee: Mapped[int] = mapped_column(default=0)
    extra_guest_fee: Mapped[int] = mapped_column(default=0)
    pet_fee: Mapped[int] = mapped_column(default=0)
    service_fee: Mapped[int] = mapped_column(default=0)
    taxes: Mapped[int] = mapped_column(default=0)
    total: Mapped[int]
    host_payout: Mapped[int]
    refund_amount: Mapped[int] = mapped_column(default=0)
    promo_applied: Mapped[bool] = mapped_column(default=False)
    cancellation_policy: Mapped[str] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)

    listing: Mapped[Listing] = relationship()
    guest: Mapped[User] = relationship()
    events: Mapped[list["BookingEvent"]] = relationship(cascade="all, delete-orphan")
    payments: Mapped[list["Payment"]] = relationship(cascade="all, delete-orphan")
    reviews: Mapped[list["Review"]] = relationship(back_populates="booking")


class BookingEvent(Base):
    """Audit trail: one row per status change."""

    __tablename__ = "booking_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), index=True
    )
    from_status: Mapped[str | None] = mapped_column(String(20))
    to_status: Mapped[str] = mapped_column(String(20))
    actor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    note: Mapped[str] = mapped_column(default="")
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class Payment(Base):
    """Mock ledger. Only the last four card digits are ever stored."""

    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint(
            "status IN ('authorized','captured','voided','refunded')", name="ck_payment_status"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[str] = mapped_column(String(12))
    amount: Mapped[int]
    method_last4: Mapped[str] = mapped_column(String(4))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class Review(Base):
    """One per side per booking; hidden until both sides submit or the window closes."""

    __tablename__ = "reviews"
    __table_args__ = (
        UniqueConstraint("booking_id", "author_role", name="uq_review_once"),
        CheckConstraint("author_role IN ('guest','host')", name="ck_review_role"),
        CheckConstraint("status IN ('hidden','published')", name="ck_review_status"),
        CheckConstraint("overall BETWEEN 1 AND 5", name="ck_review_overall"),
        *(
            CheckConstraint(f"{name} BETWEEN 1 AND 5", name=f"ck_review_{name}")
            for name in REVIEW_CATEGORIES
        ),
        Index("ix_reviews_listing_status", "listing_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"))
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id"))
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    author_role: Mapped[str] = mapped_column(String(5))
    overall: Mapped[int]
    # Category ratings are NULL on host-to-guest reviews (a NULL passes CHECK).
    cleanliness: Mapped[int | None]
    accuracy: Mapped[int | None]
    check_in: Mapped[int | None]
    communication: Mapped[int | None]
    location: Mapped[int | None]
    value: Mapped[int | None]
    body: Mapped[str]
    private_note: Mapped[str] = mapped_column(default="")
    host_reply: Mapped[str | None]
    status: Mapped[str] = mapped_column(String(10), default="hidden")
    published_at: Mapped[datetime | None]
    window_closes_at: Mapped[datetime]
    created_at: Mapped[datetime] = mapped_column(default=utcnow)

    booking: Mapped[Booking] = relationship(back_populates="reviews")
    author: Mapped[User] = relationship()
