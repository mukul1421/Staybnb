from fastapi import APIRouter, Depends, Response, UploadFile
from sqlalchemy import select

from app.core.clock import utcnow
from app.core.config import settings
from app.core.db import begin_immediate
from app.models import Notification, User
from app.routers.deps import (
    SESSION_COOKIE, CurrentUser, Db, OptionalUser, SessionToken, limit_sign_ins,
)
from app.schemas.booking import GuestReviewsOut
from app.schemas.user import LoginIn, NotificationOut, ProfileIn, SignupIn, SupabaseLoginIn, UserOut
from app.services import auth, guest_reviews, supabase, uploads

router = APIRouter(tags=["auth"])
LIMITED = [Depends(limit_sign_ins)]


def start_session(response: Response, db: Db, user: User) -> User:
    response.set_cookie(
        SESSION_COOKIE, auth.open_session(db, user), httponly=True, samesite="lax",
        secure=settings.cookie_secure, max_age=settings.session_days * 86400,
    )
    return user


@router.post("/auth/login", response_model=UserOut, dependencies=LIMITED)
def login(data: LoginIn, response: Response, db: Db) -> User:
    return start_session(response, db, auth.find_user(db, data.email))


@router.post("/auth/signup", response_model=UserOut, status_code=201, dependencies=LIMITED)
def signup(data: SignupIn, response: Response, db: Db) -> User:
    return start_session(response, db, auth.sign_up(db, data.email, data.name))


@router.post("/auth/supabase", response_model=UserOut, dependencies=LIMITED)
def login_with_supabase(data: SupabaseLoginIn, response: Response, db: Db) -> User:
    """Swaps a Supabase sign-in for our own session cookie."""
    db.commit()  # don't hold the write lock while we wait for Supabase
    identity = supabase.verify_token(data.access_token)
    begin_immediate(db)
    return start_session(response, db, auth.user_for_identity(db, identity))


@router.post("/auth/logout", status_code=204)
def logout(response: Response, db: Db, token: SessionToken = None) -> None:
    if token:
        auth.close_session(db, token)
    response.delete_cookie(SESSION_COOKIE)


@router.get("/me", response_model=UserOut | None)
def me(user: OptionalUser) -> User | None:
    """null when logged out, so the page can ask without causing an error."""
    return user


@router.patch("/me", response_model=UserOut)
def update_profile(data: ProfileIn, user: CurrentUser, db: Db) -> User:
    user.name, user.bio, user.languages = data.name, data.bio, data.languages
    db.commit()
    return user


@router.post("/me/avatar", response_model=UserOut)
def update_avatar(file: UploadFile, user: CurrentUser, db: Db) -> User:
    db.commit()  # storing the photo can be slow, so let other writes through
    url = uploads.save_photo(file.file.read(uploads.MAX_BYTES + 1))
    begin_immediate(db)
    user.avatar_url = url
    db.commit()
    return user


@router.post("/me/become-host", response_model=UserOut)
def become_host(user: CurrentUser, db: Db) -> User:
    auth.become_host(db, user)
    return user


@router.get("/me/reviews")
def reviews_about_me(user: CurrentUser, db: Db) -> GuestReviewsOut:
    return guest_reviews.about(db, user.id)


@router.get("/notifications", response_model=list[NotificationOut])
def notifications(user: CurrentUser, db: Db) -> list[Notification]:
    query = select(Notification).where(Notification.user_id == user.id)
    return list(db.scalars(query.order_by(Notification.id.desc()).limit(50)))


@router.post("/notifications/read", status_code=204)
def mark_read(user: CurrentUser, db: Db) -> None:
    unread = Notification.read_at.is_(None)
    for item in db.scalars(select(Notification).where(Notification.user_id == user.id, unread)):
        item.read_at = utcnow()
    db.commit()
