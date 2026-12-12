import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.errors import conflict, not_found
from app.models import Listing, User, Wishlist, WishlistItem
from app.schemas.wishlist import (
    WishlistDetail, WishlistItemIn, WishlistItemOut, WishlistSummary,
)
from app.services import listings, search

MAX_ITEMS = 100
COVER_PHOTOS = 4
ITEM_LOADS = selectinload(Wishlist.items).joinedload(WishlistItem.listing)


def _live_items(wishlist: Wishlist) -> list[WishlistItem]:
    """Saved places the host has since unlisted or deleted are hidden."""
    return [
        item for item in wishlist.items
        if item.listing.status == "listed" and item.listing.deleted_at is None
    ]


def summarise(wishlist: Wishlist) -> WishlistSummary:
    items = _live_items(wishlist)
    covers = [item.listing.photos[0].url for item in items if item.listing.photos]
    return WishlistSummary(
        id=wishlist.id, name=wishlist.name, share_token=wishlist.share_token,
        listing_ids=[item.listing_id for item in items], covers=covers[:COVER_PHOTOS],
    )


def list_for(db: Session, user: User) -> list[WishlistSummary]:
    rows = db.scalars(
        select(Wishlist)
        .where(Wishlist.user_id == user.id)
        .options(ITEM_LOADS.selectinload(Listing.photos))
        .order_by(Wishlist.created_at.desc(), Wishlist.id.desc())
    )
    return [summarise(wishlist) for wishlist in rows]


def get_owned(db: Session, wishlist_id: int, user: User) -> Wishlist:
    wishlist = db.scalar(
        select(Wishlist).where(Wishlist.id == wishlist_id, Wishlist.user_id == user.id)
    )
    if wishlist is None:
        raise not_found("Wishlist")
    return wishlist


def get_shared(db: Session, token: str) -> Wishlist:
    wishlist = db.scalar(select(Wishlist).where(Wishlist.share_token == token))
    if wishlist is None:
        raise not_found("Wishlist")
    return wishlist


def detail(db: Session, wishlist: Wishlist, is_owner: bool) -> WishlistDetail:
    items = _live_items(wishlist)
    cards = search.cards_for(db, [item.listing for item in items])
    return WishlistDetail(
        id=wishlist.id, name=wishlist.name,
        share_token=wishlist.share_token if is_owner else None,
        items=[
            WishlistItemOut(
                listing=card, note=item.note if is_owner else "",
                saved_checkin=item.saved_checkin, saved_checkout=item.saved_checkout,
                saved_guests=item.saved_guests,
            )
            for item, card in zip(items, cards, strict=True)
        ],
    )


def create(db: Session, user: User, name: str) -> Wishlist:
    wishlist = Wishlist(user_id=user.id, name=name.strip(), share_token=secrets.token_urlsafe(16))
    db.add(wishlist)
    db.commit()
    return wishlist


def add_item(db: Session, wishlist: Wishlist, data: WishlistItemIn) -> None:
    """Saving a place twice is harmless."""
    if any(item.listing_id == data.listing_id for item in wishlist.items):
        return
    if len(wishlist.items) >= MAX_ITEMS:
        raise conflict("wishlist_full", f"A wishlist can hold up to {MAX_ITEMS} places.")
    listing = listings.get_public(db, data.listing_id)
    wishlist.items.append(
        WishlistItem(
            listing_id=listing.id, saved_checkin=data.checkin, saved_checkout=data.checkout,
            saved_guests=data.guests,
        )
    )
    db.commit()


def find_item(db: Session, wishlist: Wishlist, listing_id: int) -> WishlistItem:
    item = db.scalar(
        select(WishlistItem)
        .where(WishlistItem.wishlist_id == wishlist.id, WishlistItem.listing_id == listing_id)
        .options(joinedload(WishlistItem.listing))
    )
    if item is None:
        raise not_found("Saved place")
    return item
