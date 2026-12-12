from datetime import date, datetime, time

from sqlalchemy import (
    JSON, CheckConstraint, Column, ForeignKey, Index, String, Table, UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.clock import utcnow
from app.core.db import Base
from app.models.user import User

listing_amenities = Table(
    "listing_amenities",
    Base.metadata,
    Column("listing_id", ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True),
    Column("amenity_id", ForeignKey("amenities.id"), primary_key=True, index=True),
)

listing_categories = Table(
    "listing_categories",
    Base.metadata,
    Column("listing_id", ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True),
    Column("category_id", ForeignKey("categories.id"), primary_key=True, index=True),
)


class Amenity(Base):
    __tablename__ = "amenities"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(60), unique=True)
    group: Mapped[str] = mapped_column(String(60))
    icon_key: Mapped[str] = mapped_column(String(40))


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True)
    label: Mapped[str] = mapped_column(String(40))


class Listing(Base):
    """A place to stay. Money is in minor units (paise); dates are local."""

    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("status IN ('draft','listed','unlisted')", name="ck_listing_status"),
        CheckConstraint("base_price >= 0", name="ck_listing_price"),
        CheckConstraint("min_nights >= 1 AND max_nights >= min_nights", name="ck_listing_nights"),
        CheckConstraint(
            "cancellation_policy IN ('flexible','moderate','limited','firm')",
            name="ck_listing_policy",
        ),
        Index("ix_listings_city_status", "city", "status"),
        Index("ix_listings_base_price", "base_price"),
        Index("ix_listings_lat_lng", "lat", "lng"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    host_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(50), default="")
    description: Mapped[str] = mapped_column(default="")
    property_type: Mapped[str] = mapped_column(String(40), default="House")
    privacy_type: Mapped[str] = mapped_column(String(20), default="entire")  # entire/room/shared
    status: Mapped[str] = mapped_column(String(10), default="draft")

    address: Mapped[str] = mapped_column(default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    region: Mapped[str] = mapped_column(String(80), default="")
    country: Mapped[str] = mapped_column(String(80), default="")
    lat: Mapped[float] = mapped_column(default=0.0)
    lng: Mapped[float] = mapped_column(default=0.0)
    timezone: Mapped[str] = mapped_column(String(40), default="Asia/Kolkata")
    neighbourhood_text: Mapped[str] = mapped_column(default="")

    max_guests: Mapped[int] = mapped_column(default=2)
    bedrooms: Mapped[int] = mapped_column(default=1)
    beds: Mapped[int] = mapped_column(default=1)
    bathrooms: Mapped[float] = mapped_column(default=1)

    currency: Mapped[str] = mapped_column(String(3), default="INR")
    base_price: Mapped[int] = mapped_column(default=0)
    weekend_price: Mapped[int | None]
    cleaning_fee: Mapped[int] = mapped_column(default=0)
    extra_guest_fee: Mapped[int] = mapped_column(default=0)
    included_guests: Mapped[int] = mapped_column(default=2)
    pet_fee: Mapped[int] = mapped_column(default=0)
    weekly_discount_pct: Mapped[int] = mapped_column(default=0)
    monthly_discount_pct: Mapped[int] = mapped_column(default=0)
    new_listing_promo_remaining: Mapped[int] = mapped_column(default=0)

    min_nights: Mapped[int] = mapped_column(default=1)
    max_nights: Mapped[int] = mapped_column(default=365)
    advance_notice_days: Mapped[int] = mapped_column(default=0)
    prep_days: Mapped[int] = mapped_column(default=0)
    window_months: Mapped[int] = mapped_column(default=12)
    check_in_time: Mapped[time] = mapped_column(default=time(14))
    check_out_time: Mapped[time] = mapped_column(default=time(11))
    instant_book: Mapped[bool] = mapped_column(default=True)
    cancellation_policy: Mapped[str] = mapped_column(String(10), default="flexible")

    pets_allowed: Mapped[bool] = mapped_column(default=False)
    is_luxe: Mapped[bool] = mapped_column(default=False)
    house_rules: Mapped[list[str]] = mapped_column(JSON, default=list)
    safety: Mapped[list[str]] = mapped_column(JSON, default=list)
    highlights: Mapped[list[str]] = mapped_column(JSON, default=list)

    # Cached aggregates, refreshed whenever a review is published.
    rating: Mapped[float | None]
    review_count: Mapped[int] = mapped_column(default=0)
    is_guest_favorite: Mapped[bool] = mapped_column(default=False)

    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    deleted_at: Mapped[datetime | None]  # soft delete keeps booking history intact

    host: Mapped[User] = relationship()
    photos: Mapped[list["ListingPhoto"]] = relationship(
        order_by="ListingPhoto.position", cascade="all, delete-orphan"
    )
    rooms: Mapped[list["ListingRoom"]] = relationship(cascade="all, delete-orphan")
    amenities: Mapped[list[Amenity]] = relationship(secondary=listing_amenities)
    categories: Mapped[list[Category]] = relationship(secondary=listing_categories)
    calendar: Mapped[list["CalendarBlock"]] = relationship(cascade="all, delete-orphan")


class ListingPhoto(Base):
    """Photos in display order; position 0 is the cover."""

    __tablename__ = "listing_photos"

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("listings.id", ondelete="CASCADE"), index=True
    )
    url: Mapped[str]
    caption: Mapped[str] = mapped_column(default="")
    position: Mapped[int] = mapped_column(default=0)


class ListingRoom(Base):
    __tablename__ = "listing_rooms"

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(
        ForeignKey("listings.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(60))
    bed_types: Mapped[list[str]] = mapped_column(JSON, default=list)


class CalendarBlock(Base):
    """A host's edit to a half-open date range: closed, or re-priced, or both."""

    __tablename__ = "calendar_blocks"
    __table_args__ = (
        CheckConstraint("end_date > start_date", name="ck_block_range"),
        Index("ix_blocks_listing_dates", "listing_id", "start_date", "end_date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id", ondelete="CASCADE"))
    start_date: Mapped[date]
    end_date: Mapped[date]
    is_blocked: Mapped[bool] = mapped_column(default=True)
    price_override: Mapped[int | None]


class ListingReport(Base):
    __tablename__ = "listing_reports"
    __table_args__ = (UniqueConstraint("listing_id", "reporter_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id", ondelete="CASCADE"))
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    reason: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
