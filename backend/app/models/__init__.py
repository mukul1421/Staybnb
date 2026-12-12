"""Importing this package registers every table on Base.metadata."""
from app.models.booking import Booking, BookingEvent, Payment, Review
from app.models.listing import (
    Amenity, CalendarBlock, Category, Listing, ListingPhoto, ListingReport, ListingRoom,
)
from app.models.message import Conversation, Message
from app.models.user import Notification, User, UserSession
from app.models.wishlist import Wishlist, WishlistItem

__all__ = [
    "Amenity", "Booking", "BookingEvent", "CalendarBlock", "Category", "Conversation",
    "Listing", "ListingPhoto", "ListingReport", "ListingRoom", "Message", "Notification", "Payment", "Review",
    "User", "UserSession", "Wishlist", "WishlistItem",
]
