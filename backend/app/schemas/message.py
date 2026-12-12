from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

Body = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
Role = Literal["guest", "host"]


class MessageIn(BaseModel):
    body: Body


class StartConversationIn(MessageIn):
    listing_id: int


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_id: int
    body: str
    created_at: datetime


class ConversationOut(BaseModel):
    """A thread as one person sees it: `role` is theirs, `other_*` is the other side."""

    id: int
    role: Role
    listing_id: int
    listing_title: str
    listing_photo: str | None
    other_name: str
    other_avatar: str | None
    last_message: str
    last_message_at: datetime
    unread: int


class ConversationBooking(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    confirmation_code: str
    status: str
    check_in: date
    check_out: date


class ThreadOut(BaseModel):
    id: int
    role: Role
    listing_id: int
    listing_title: str
    listing_photo: str | None
    other_name: str
    other_avatar: str | None
    booking: ConversationBooking | None
    messages: list[MessageOut]


class ConversationRef(BaseModel):
    id: int


class UnreadOut(BaseModel):
    guest: int
    host: int
