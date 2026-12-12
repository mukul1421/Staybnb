"""Guest and host conversations. Clients poll, so there's no socket to manage."""
from sqlalchemy import and_, case, func, select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import invalid, not_found
from app.models import Booking, Conversation, Listing, Message, User
from app.schemas.message import (
    ConversationBooking, ConversationOut, MessageOut, Role, ThreadOut, UnreadOut,
)

MAX_MESSAGES = 200  # the newest ones; older history isn't loaded


def role_of(conversation: Conversation, user: User) -> Role:
    return "guest" if conversation.guest_id == user.id else "host"


def get_for(db: Session, conversation_id: int, user: User) -> Conversation:
    conversation = db.get(Conversation, conversation_id)
    if conversation is None or user.id not in (
        conversation.guest_id, conversation.listing.host_id
    ):
        raise not_found("Conversation")  # same answer, so ids can't be probed
    return conversation


def open_conversation(db: Session, listing: Listing, guest_id: int) -> Conversation:
    """The existing thread, or a new empty one. Doesn't commit."""
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.listing_id == listing.id, Conversation.guest_id == guest_id
        )
    )
    if conversation is None:
        conversation = Conversation(listing_id=listing.id, guest_id=guest_id)
        db.add(conversation)
        db.flush()
    return conversation


def add_message(db: Session, conversation: Conversation, sender: User, body: str) -> Message:
    """Sending also marks the thread read for the sender. Doesn't commit."""
    message = Message(conversation_id=conversation.id, sender_id=sender.id, body=body)
    db.add(message)
    db.flush()
    set_read(conversation, sender, message.id)
    return message


def set_read(conversation: Conversation, user: User, message_id: int) -> None:
    if role_of(conversation, user) == "guest":
        conversation.guest_read_id = message_id
    else:
        conversation.host_read_id = message_id


def start(db: Session, listing: Listing, guest: User, body: str) -> Conversation:
    if listing.host_id == guest.id:
        raise invalid("own_listing", "This is your own listing.")
    conversation = open_conversation(db, listing, guest.id)
    add_message(db, conversation, guest, body)
    db.commit()
    return conversation


def mark_read(db: Session, conversation: Conversation, user: User) -> None:
    latest = db.scalar(
        select(func.max(Message.id)).where(Message.conversation_id == conversation.id)
    )
    set_read(conversation, user, latest or 0)
    db.commit()


# --- reading -----------------------------------------------------------------


def list_for(db: Session, user: User, role: Role) -> list[ConversationOut]:
    """Newest first, with the last message and unread count from one grouped query."""
    read_id = Conversation.guest_read_id if role == "guest" else Conversation.host_read_id
    is_unread = and_(Message.id > read_id, Message.sender_id != user.id)
    summary = (
        select(
            Message.conversation_id, func.max(Message.id).label("last_id"),
            func.sum(case((is_unread, 1), else_=0)).label("unread"),
        )
        .join(Conversation, Conversation.id == Message.conversation_id)
        .group_by(Message.conversation_id)
        .subquery()
    )
    mine = Conversation.guest_id == user.id if role == "guest" else Listing.host_id == user.id
    rows = db.execute(
        select(Conversation, Message, summary.c.unread)
        .join(Listing, Listing.id == Conversation.listing_id)
        .join(summary, summary.c.conversation_id == Conversation.id)
        .join(Message, Message.id == summary.c.last_id)
        .where(mine)
        .options(
            joinedload(Conversation.listing).selectinload(Listing.photos),
            joinedload(Conversation.listing).joinedload(Listing.host),
            joinedload(Conversation.guest),
        )
        .order_by(Message.id.desc())
    )
    return [
        ConversationOut(
            **_header(conversation, user), last_message=last.body,
            last_message_at=last.created_at, unread=unread,
        )
        for conversation, last, unread in rows
    ]


def _header(conversation: Conversation, user: User) -> dict[str, object]:
    listing, role = conversation.listing, role_of(conversation, user)
    other = listing.host if role == "guest" else conversation.guest
    return {
        "id": conversation.id, "role": role, "listing_id": listing.id,
        "listing_title": listing.title,
        "listing_photo": listing.photos[0].url if listing.photos else None,
        "other_name": other.name, "other_avatar": other.avatar_url,
    }


def thread(db: Session, conversation: Conversation, user: User) -> ThreadOut:
    newest = db.scalars(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.id.desc())
        .limit(MAX_MESSAGES)
    ).all()
    booking = db.scalar(
        select(Booking)
        .where(
            Booking.listing_id == conversation.listing_id,
            Booking.guest_id == conversation.guest_id,
        )
        .order_by(Booking.id.desc())
        .limit(1)
    )
    return ThreadOut(
        **_header(conversation, user),
        booking=ConversationBooking.model_validate(booking) if booking else None,
        messages=[MessageOut.model_validate(message) for message in reversed(newest)],
    )


def unread(db: Session, user: User) -> UnreadOut:
    """Messages waiting, counted separately for travelling and hosting."""

    def count(read_id, mine) -> int:
        return db.scalar(
            select(func.count())
            .select_from(Message)
            .join(Conversation, Conversation.id == Message.conversation_id)
            .join(Listing, Listing.id == Conversation.listing_id)
            .where(mine, Message.sender_id != user.id, Message.id > read_id)
        ) or 0

    return UnreadOut(
        guest=count(Conversation.guest_read_id, Conversation.guest_id == user.id),
        host=count(Conversation.host_read_id, Listing.host_id == user.id),
    )
