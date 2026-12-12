from fastapi import APIRouter

from app.routers.deps import CurrentUser, Db
from app.schemas.wishlist import (
    NoteIn, WishlistDetail, WishlistIn, WishlistItemIn, WishlistSummary,
)
from app.services import wishlists

router = APIRouter(prefix="/wishlists", tags=["wishlists"])


@router.get("")
def list_wishlists(db: Db, user: CurrentUser) -> list[WishlistSummary]:
    return wishlists.list_for(db, user)


@router.post("", status_code=201)
def create_wishlist(data: WishlistIn, db: Db, user: CurrentUser) -> WishlistSummary:
    return wishlists.summarise(wishlists.create(db, user, data.name))


@router.get("/shared/{token}")
def shared_wishlist(token: str, db: Db) -> WishlistDetail:
    return wishlists.detail(db, wishlists.get_shared(db, token), is_owner=False)


@router.get("/{wishlist_id}")
def get_wishlist(wishlist_id: int, db: Db, user: CurrentUser) -> WishlistDetail:
    return wishlists.detail(db, wishlists.get_owned(db, wishlist_id, user), is_owner=True)


@router.patch("/{wishlist_id}")
def rename_wishlist(
    wishlist_id: int, data: WishlistIn, db: Db, user: CurrentUser
) -> WishlistSummary:
    wishlist = wishlists.get_owned(db, wishlist_id, user)
    wishlist.name = data.name.strip()
    db.commit()
    return wishlists.summarise(wishlist)


@router.delete("/{wishlist_id}", status_code=204)
def delete_wishlist(wishlist_id: int, db: Db, user: CurrentUser) -> None:
    db.delete(wishlists.get_owned(db, wishlist_id, user))
    db.commit()


@router.post("/{wishlist_id}/items", status_code=204)
def save_listing(wishlist_id: int, data: WishlistItemIn, db: Db, user: CurrentUser) -> None:
    wishlists.add_item(db, wishlists.get_owned(db, wishlist_id, user), data)


@router.patch("/{wishlist_id}/items/{listing_id}", status_code=204)
def edit_note(wishlist_id: int, listing_id: int, data: NoteIn, db: Db, user: CurrentUser) -> None:
    wishlist = wishlists.get_owned(db, wishlist_id, user)
    wishlists.find_item(db, wishlist, listing_id).note = data.note
    db.commit()


@router.delete("/{wishlist_id}/items/{listing_id}", status_code=204)
def remove_listing(wishlist_id: int, listing_id: int, db: Db, user: CurrentUser) -> None:
    wishlist = wishlists.get_owned(db, wishlist_id, user)
    db.delete(wishlists.find_item(db, wishlist, listing_id))
    db.commit()
