from fastapi import APIRouter, Depends

from app.core.errors import not_found
from app.models import Conversation, Message
from app.repositories import listings as listing_repo
from app.routers.deps import CurrentUser, Db, limit_messages
from app.schemas.message import (
    ConversationOut, ConversationRef, MessageIn, MessageOut, Role, StartConversationIn,
    ThreadOut, UnreadOut,
)
from app.services import bookings, messages

router = APIRouter(tags=["messages"])
LIMITED = [Depends(limit_messages)]


@router.get("/conversations")
def my_conversations(db: Db, user: CurrentUser, role: Role = "guest") -> list[ConversationOut]:
    return messages.list_for(db, user, role)


@router.get("/conversations/unread")
def unread_counts(db: Db, user: CurrentUser) -> UnreadOut:
    return messages.unread(db, user)


@router.post("/conversations", status_code=201, dependencies=LIMITED)
def start_conversation(data: StartConversationIn, db: Db, user: CurrentUser) -> ConversationRef:
    listing = listing_repo.get(db, data.listing_id)
    if listing is None or listing.status != "listed":
        raise not_found("Listing")
    return ConversationRef(id=messages.start(db, listing, user, data.body).id)


@router.post("/bookings/{code}/conversation")
def conversation_for_booking(code: str, db: Db, user: CurrentUser) -> ConversationRef:
    """Opens the thread behind a reservation, for either side."""
    booking = bookings.get_by_code(db, code)
    if user.id not in (booking.guest_id, booking.listing.host_id):
        raise not_found("Reservation")
    conversation = messages.open_conversation(db, booking.listing, booking.guest_id)
    db.commit()
    return ConversationRef(id=conversation.id)


@router.get("/conversations/{conversation_id}")
def read_conversation(conversation_id: int, db: Db, user: CurrentUser) -> ThreadOut:
    return messages.thread(db, messages.get_for(db, conversation_id, user), user)


@router.post(
    "/conversations/{conversation_id}/messages", response_model=MessageOut, status_code=201,
    dependencies=LIMITED,
)
def send_message(conversation_id: int, data: MessageIn, db: Db, user: CurrentUser) -> Message:
    conversation: Conversation = messages.get_for(db, conversation_id, user)
    message = messages.add_message(db, conversation, user, data.body)
    db.commit()
    return message


@router.post("/conversations/{conversation_id}/read", status_code=204)
def mark_conversation_read(conversation_id: int, db: Db, user: CurrentUser) -> None:
    messages.mark_read(db, messages.get_for(db, conversation_id, user), user)
