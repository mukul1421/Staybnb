from datetime import date

from pydantic import BaseModel, Field

from app.schemas.listing import ListingCard


class WishlistIn(BaseModel):
    name: str = Field(min_length=1, max_length=50)


class WishlistItemIn(BaseModel):
    listing_id: int
    checkin: date | None = None
    checkout: date | None = None
    guests: int | None = Field(None, ge=1, le=16)


class NoteIn(BaseModel):
    note: str = Field(max_length=250)


class WishlistItemOut(BaseModel):
    listing: ListingCard
    note: str
    saved_checkin: date | None
    saved_checkout: date | None
    saved_guests: int | None


class WishlistSummary(BaseModel):
    id: int
    name: str
    share_token: str
    listing_ids: list[int]
    covers: list[str]


class WishlistDetail(BaseModel):
    id: int
    name: str
    share_token: str | None  # hidden from people viewing a shared link
    items: list[WishlistItemOut]
