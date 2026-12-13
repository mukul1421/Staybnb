"""Listing shapes. All money fields are integers in minor units (paise)."""
from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

PolicyName = Literal["flexible", "moderate", "limited", "firm"]
PrivacyType = Literal["entire", "room", "shared"]


class PriceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    nights: int
    nightly_subtotal: int
    average_nightly: int
    discount: int
    discount_label: str
    cleaning_fee: int
    extra_guest_fee: int
    pet_fee: int
    service_fee: int
    total_before_taxes: int
    taxes: int
    total: int


class QuoteOut(BaseModel):
    """`error` is set when the stay can't be booked; the price is still shown."""

    price: PriceOut | None
    error: str | None
    error_code: str | None


class ListingCard(BaseModel):
    id: int
    title: str
    property_type: str
    privacy_type: PrivacyType
    city: str
    region: str
    country: str
    lat: float
    lng: float
    photos: list[str]
    rating: float | None  # None until there are 3 reviews
    review_count: int
    is_guest_favorite: bool
    is_superhost: bool
    bedrooms: int
    beds: int
    max_guests: int
    base_price: int
    currency: str
    check_in: date | None  # searched dates, or the next open stay
    check_out: date | None
    price: PriceOut | None


class HistogramBucket(BaseModel):
    start: int
    count: int


class SearchOut(BaseModel):
    items: list[ListingCard]
    total_count: int
    page: int
    page_count: int
    price_min: int
    price_max: int
    price_histogram: list[HistogramBucket]


class CountOut(BaseModel):
    count: int


class SearchParams(BaseModel):
    location: str = ""
    checkin: date | None = None
    checkout: date | None = None
    flex_days: int = Field(0, ge=0, le=14)
    adults: int = Field(0, ge=0, le=16)
    children: int = Field(0, ge=0, le=15)
    infants: int = Field(0, ge=0, le=5)
    pets: int = Field(0, ge=0, le=5)
    category: str | None = None
    min_price: int | None = Field(None, ge=0)
    max_price: int | None = Field(None, ge=0)
    type_of_place: Literal["room", "entire"] | None = None
    property_types: list[str] = []
    bedrooms: int = Field(0, ge=0)
    beds: int = Field(0, ge=0)
    bathrooms: int = Field(0, ge=0)
    amenities: list[int] = []
    instant_book: bool = False
    self_check_in: bool = False
    free_cancellation: bool = False
    allows_pets: bool = False
    guest_favorite: bool = False
    superhost: bool = False
    luxe: bool = False
    host_languages: list[str] = []
    north: float | None = None
    south: float | None = None
    east: float | None = None
    west: float | None = None
    page: int = Field(1, ge=1, le=15)
    page_size: int = Field(18, ge=1, le=50)

    @model_validator(mode="after")
    def dates_come_in_pairs(self) -> "SearchParams":
        if (self.checkin is None) != (self.checkout is None):
            raise ValueError("Choose both a check-in and a checkout date.")
        if self.checkin and self.checkout and self.checkout <= self.checkin:
            raise ValueError("Checkout must be after check-in.")
        return self

    @property
    def guests(self) -> int:
        return self.adults + self.children


class AmenityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    group: str
    icon_key: str


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    slug: str
    label: str


class PlaceOut(BaseModel):
    name: str
    region: str
    country: str
    listing_count: int


class RoomOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    bed_types: list[str]


class HostOut(BaseModel):
    id: int
    name: str
    avatar_url: str | None
    bio: str
    languages: list[str]
    is_superhost: bool
    years_hosting: int
    response_rate: int | None  # None until someone sends a request
    review_count: int
    rating: float | None


class ListingDetail(ListingCard):
    """Public page data. The street address is left out until a stay is booked."""

    description: str
    neighbourhood_text: str
    bathrooms: float
    included_guests: int
    min_nights: int
    max_nights: int
    instant_book: bool
    cancellation_policy: PolicyName
    check_in_time: time
    check_out_time: time
    pets_allowed: bool
    house_rules: list[str]
    safety: list[str]
    highlights: list[str]
    rooms: list[RoomOut]
    amenities: list[AmenityOut]
    category_averages: dict[str, float]
    rating_counts: dict[int, int]
    host: HostOut


class BusyRange(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    start: date
    end: date  # exclusive


class AvailabilityOut(BaseModel):
    first_date: date
    last_date: date
    min_nights: int
    max_nights: int
    busy: list[BusyRange]


class ReviewOut(BaseModel):
    id: int
    author_name: str
    author_avatar: str | None
    author_since: datetime
    overall: int
    body: str
    host_reply: str | None
    nights: int
    published_at: datetime


class ReviewPage(BaseModel):
    items: list[ReviewOut]
    total: int


class ReportIn(BaseModel):
    reason: str = Field(min_length=1, max_length=80)
