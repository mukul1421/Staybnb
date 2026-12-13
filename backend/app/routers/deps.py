from typing import Annotated

from fastapi import Cookie, Depends, Request
from sqlalchemy.orm import Session

from app.core import limits
from app.core.db import get_db
from app.core.errors import AppError, forbidden
from app.models import User
from app.services import auth

SESSION_COOKIE = "staybnb_session"

Db = Annotated[Session, Depends(get_db)]
SessionToken = Annotated[str | None, Cookie(alias=SESSION_COOKIE)]


def optional_user(db: Db, token: SessionToken = None) -> User | None:
    return auth.user_for_token(db, token) if token else None


def current_user(user: Annotated[User | None, Depends(optional_user)]) -> User:
    if user is None:
        raise AppError(401, "login_required", "Log in to continue.")
    return user


def current_host(user: Annotated[User, Depends(current_user)]) -> User:
    if not user.is_host:
        raise forbidden("Become a host to use this.")
    return user


def limit_sign_ins(request: Request) -> None:
    """By address, as we don't know who it is yet. The proxy in front of us adds
    the header; it can be faked, so this slows people down rather than stops them."""
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    limits.sign_ins.check(forwarded or (request.client.host if request.client else "unknown"))


def limit_messages(user: Annotated[User, Depends(current_user)]) -> None:
    limits.messages.check(str(user.id))


OptionalUser = Annotated[User | None, Depends(optional_user)]
CurrentUser = Annotated[User, Depends(current_user)]
CurrentHost = Annotated[User, Depends(current_host)]
