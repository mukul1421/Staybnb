"""Importing this package registers every table on Base.metadata."""
from app.models.booking import Booking, BookingEvent, Payment, Review
from app.models.listing import (
    Amenity, CalendarBlock, Category, Listing, ListingPhoto, ListingReport, ListingRoom,
)
from app.models.user import Notification, User, UserSession
from app.models.wishlist import Wishlist, WishlistItem

__all__ = [
    "Amenity", "Booking", "BookingEvent", "CalendarBlock", "Category", "Listing",
    "ListingPhoto", "ListingReport", "ListingRoom", "Notification", "Payment", "Review",
    "User", "UserSession", "Wishlist", "WishlistItem",
]
