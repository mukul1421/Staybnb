from datetime import date, datetime, time

from pydantic import BaseModel, Field

from app.schemas.listing import PolicyName, PriceOut

Score = Field(ge=1, le=5)


class BookingIn(BaseModel):
    """The browser checks the mock card and sends only its last four digits."""

    listing_id: int
    check_in: date
    check_out: date
    adults: int = Field(1, ge=1, le=16)
    children: int = Field(0, ge=0, le=15)
    infants: int = Field(0, ge=0, le=5)
    pets: int = Field(0, ge=0, le=5)
    card_last4: str = Field(pattern=r"^\d{4}$")
    message: str = Field("", max_length=1000)
    # The total the guest was shown. If it's out of date, nothing is booked.
    expected_total: int | None = None


class BookingOut(BaseModel):
    id: int
    confirmation_code: str
    status: str
    instant: bool
    check_in: date
    check_out: date
    check_in_time: time
    check_out_time: time
    adults: int
    children: int
    infants: int
    pets: int
    price: PriceOut
    currency: str
    host_payout: int | None  # only sent to the host
    refund_amount: int
    card_last4: str
    cancellation_policy: PolicyName
    free_cancellation_until: datetime
    expires_at: datetime | None
    created_at: datetime
    guest_message: str
    listing_id: int
    listing_title: str
    listing_photo: str | None
    property_type: str
    city: str
    country: str
    address: str | None  # only once the stay is confirmed
    house_rules: list[str]
    host_name: str
    host_avatar: str | None
    guest_name: str
    guest_avatar: str | None
    can_review: bool
    can_cancel: bool


class CancelPreview(BaseModel):
    paid: int
    refund: int
    is_full: bool
    currency: str


class ReviewIn(BaseModel):
    overall: int = Score
    cleanliness: int = Score
    accuracy: int = Score
    check_in: int = Score
    communication: int = Score
    location: int = Score
    value: int = Score
    body: str = Field(min_length=10, max_length=2000)
    private_note: str = Field("", max_length=1000)


class HostReviewIn(BaseModel):
    overall: int = Score
    body: str = Field(min_length=10, max_length=2000)


class GuestReviewOut(BaseModel):
    id: int
    host_name: str
    host_avatar: str | None
    overall: int
    body: str
    published_at: datetime


class GuestReviewsOut(BaseModel):
    rating: float | None
    items: list[GuestReviewOut]


class DeclineIn(BaseModel):
    reason: str = Field("", max_length=200)


class ReplyIn(BaseModel):
    reply: str = Field(min_length=1, max_length=1000)
