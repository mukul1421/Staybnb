from fastapi import APIRouter, Response
from sqlalchemy import select

from app.core.clock import utcnow
from app.core.config import settings
from app.models import Notification, User
from app.routers.deps import SESSION_COOKIE, CurrentUser, Db, OptionalUser, SessionToken
from app.schemas.user import LoginIn, NotificationOut, SignupIn, UserOut
from app.services import auth

router = APIRouter(tags=["auth"])


def start_session(response: Response, db: Db, user: User) -> User:
    response.set_cookie(
        SESSION_COOKIE, auth.open_session(db, user), httponly=True, samesite="lax",
        secure=settings.cookie_secure, max_age=settings.session_days * 86400,
    )
    return user


@router.post("/auth/login", response_model=UserOut)
def login(data: LoginIn, response: Response, db: Db) -> User:
    return start_session(response, db, auth.find_user(db, data.email))


@router.post("/auth/signup", response_model=UserOut, status_code=201)
def signup(data: SignupIn, response: Response, db: Db) -> User:
    return start_session(response, db, auth.sign_up(db, data.email, data.name))


@router.post("/auth/logout", status_code=204)
def logout(response: Response, db: Db, token: SessionToken = None) -> None:
    if token:
        auth.close_session(db, token)
    response.delete_cookie(SESSION_COOKIE)


@router.get("/me", response_model=UserOut | None)
def me(user: OptionalUser) -> User | None:
    """null when logged out, so the page can ask without causing an error."""
    return user


@router.post("/me/become-host", response_model=UserOut)
def become_host(user: CurrentUser, db: Db) -> User:
    auth.become_host(db, user)
    return user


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
