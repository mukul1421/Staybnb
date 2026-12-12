from typing import Annotated

from fastapi import Cookie, Depends
from sqlalchemy.orm import Session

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


OptionalUser = Annotated[User | None, Depends(optional_user)]
CurrentUser = Annotated[User, Depends(current_user)]
CurrentHost = Annotated[User, Depends(current_host)]
