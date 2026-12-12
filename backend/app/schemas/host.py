from datetime import date, datetime, time
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.schemas.booking import BookingOut
from app.schemas.listing import AmenityOut, PolicyName, PrivacyType

Money = Annotated[int, Field(ge=0, le=100_000_000)]
Percent = Annotated[int, Field(ge=0, le=90)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)]


class ListingPatch(BaseModel):
    """Every field is optional, so the wizard can save one step at a time."""

    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)] | None = None
    description: str | None = Field(None, max_length=2000)
    property_type: ShortText | None = None
    privacy_type: PrivacyType | None = None
    address: str | None = Field(None, max_length=200)
    city: ShortText | None = None
    region: ShortText | None = None
    country: ShortText | None = None
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)
    max_guests: int | None = Field(None, ge=1, le=16)
    bedrooms: int | None = Field(None, ge=0, le=50)
    beds: int | None = Field(None, ge=1, le=50)
    bathrooms: float | None = Field(None, ge=0, le=50)
    base_price: Money | None = None
    weekend_price: Money | None = None
    cleaning_fee: Money | None = None
    extra_guest_fee: Money | None = None
    included_guests: int | None = Field(None, ge=1, le=16)
    pet_fee: Money | None = None
    weekly_discount_pct: Percent | None = None
    monthly_discount_pct: Percent | None = None
    new_listing_promo: bool | None = None
    min_nights: int | None = Field(None, ge=1, le=365)
    max_nights: int | None = Field(None, ge=1, le=730)
    advance_notice_days: int | None = Field(None, ge=0, le=7)
    prep_days: int | None = Field(None, ge=0, le=2)
    window_months: int | None = Field(None, ge=3, le=24)
    check_in_time: time | None = None
    check_out_time: time | None = None
    instant_book: bool | None = None
    cancellation_policy: PolicyName | None = None
    pets_allowed: bool | None = None
    house_rules: list[ShortText] | None = None
    safety: list[ShortText] | None = None
    highlights: list[ShortText] | None = Field(None, max_length=2)
    amenity_ids: list[int] | None = None
    category_slugs: list[str] | None = None
    photos: list[str] | None = Field(None, max_length=30)

    @field_validator("photos")
    @classmethod
    def only_safe_photo_urls(cls, urls: list[str] | None) -> list[str] | None:
        for url in urls or []:
            if not url.startswith(("https://", "http://", "/api/v1/uploads/")):
                raise ValueError("Photo links must start with http:// or https://")
        return urls


class HostListingOut(BaseModel):
    """Everything the host can edit, plus status."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str
    title: str
    description: str
    property_type: str
    privacy_type: PrivacyType
    address: str
    city: str
    region: str
    country: str
    lat: float
    lng: float
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: float
    currency: str
    base_price: int
    weekend_price: int | None
    cleaning_fee: int
    extra_guest_fee: int
    included_guests: int
    pet_fee: int
    weekly_discount_pct: int
    monthly_discount_pct: int
    new_listing_promo_remaining: int
    min_nights: int
    max_nights: int
    advance_notice_days: int
    prep_days: int
    window_months: int
    check_in_time: time
    check_out_time: time
    instant_book: bool
    cancellation_policy: PolicyName
    pets_allowed: bool
    house_rules: list[str]
    safety: list[str]
    highlights: list[str]
    amenities: list[AmenityOut]
    category_slugs: list[str] = Field(validation_alias="categories")
    photos: list[str]
    rating: float | None
    review_count: int

    @field_validator("photos", mode="before")
    @classmethod
    def photo_urls(cls, photos: list[object]) -> list[object]:
        return [getattr(photo, "url", photo) for photo in photos]

    @field_validator("category_slugs", mode="before")
    @classmethod
    def slugs(cls, categories: list[object]) -> list[object]:
        return [getattr(category, "slug", category) for category in categories]


class TodayOut(BaseModel):
    pending: list[BookingOut]
    checking_out: list[BookingOut]
    hosting: list[BookingOut]
    arriving_soon: list[BookingOut]
    upcoming: list[BookingOut]


class CalendarDay(BaseModel):
    day: date
    price: int
    is_blocked: bool
    booking_code: str | None
    guest_name: str | None


class CalendarEdit(BaseModel):
    """Applies to nights in [start, end). A null price means the normal price."""

    start: date
    end: date
    is_blocked: bool = False
    price: Money | None = None


class HostReviewListItem(BaseModel):
    id: int
    listing_title: str
    author_name: str
    author_avatar: str | None
    overall: int
    body: str
    private_note: str | None
    host_reply: str | None
    published_at: datetime


class UploadOut(BaseModel):
    url: str


class MonthEarnings(BaseModel):
    month: str  # YYYY-MM
    amount: int


class EarningsOut(BaseModel):
    currency: str
    this_month: int
    upcoming: int
    months: list[MonthEarnings]


class Criterion(BaseModel):
    key: str
    label: str
    target: str
    current: str
    met: bool


class SuperhostProgress(BaseModel):
    is_superhost: bool
    criteria: list[Criterion]
