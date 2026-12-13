"""What hosts have said about a guest."""
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, Review
from app.schemas.booking import GuestReviewOut, GuestReviewsOut


def about(db: Session, guest_id: int) -> GuestReviewsOut:
    """Published reviews only, so neither side can peek before both have written."""
    reviews = db.scalars(
        select(Review)
        .join(Booking, Booking.id == Review.booking_id)
        .where(
            Booking.guest_id == guest_id, Review.author_role == "host",
            Review.status == "published",
        )
        .options(joinedload(Review.author))
        .order_by(Review.published_at.desc(), Review.id)
    ).all()
    return GuestReviewsOut(
        rating=round(sum(r.overall for r in reviews) / len(reviews), 2) if reviews else None,
        items=[
            GuestReviewOut(
                id=r.id, host_name=r.author.name, host_avatar=r.author.avatar_url,
                overall=r.overall, body=r.body, published_at=r.published_at or r.created_at,
            )
            for r in reviews
        ],
    )
