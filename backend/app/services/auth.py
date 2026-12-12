"""Mock sign-in: an email is enough, there are no passwords.

Sessions are still real. The browser holds a random token in an httpOnly cookie
and the database holds only its hash, so a leaked database can't be used to log in.
"""
import hashlib
import secrets
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.config import settings
from app.core.errors import AppError, conflict
from app.models import User, UserSession


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def open_session(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    expires = utcnow() + timedelta(days=settings.session_days)
    db.add(UserSession(token_hash=_hash(token), user_id=user.id, expires_at=expires))
    db.commit()
    return token


def user_for_token(db: Session, token: str) -> User | None:
    session = db.get(UserSession, _hash(token))
    return session.user if session and session.expires_at > utcnow() else None


def close_session(db: Session, token: str) -> None:
    if session := db.get(UserSession, _hash(token)):
        db.delete(session)
        db.commit()


def find_user(db: Session, email: str) -> User:
    user = db.scalar(select(User).where(User.email == email.lower()))
    if user is None:
        raise AppError(404, "no_account", "We don't have an account for that email yet.")
    return user


def sign_up(db: Session, email: str, name: str) -> User:
    if db.scalar(select(User.id).where(User.email == email.lower())):
        raise conflict("email_taken", "An account with that email already exists.")
    user = User(email=email.lower(), name=name.strip())
    db.add(user)
    db.flush()
    return user


def become_host(db: Session, user: User) -> None:
    if not user.is_host:
        user.is_host = True
        user.host_since = utcnow()
        db.commit()
