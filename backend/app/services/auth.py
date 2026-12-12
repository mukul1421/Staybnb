"""Sign-in and sessions.

With Supabase set up, people prove who they are there (Google, GitHub, or email and
password) and we swap the result for our own session. Without it, an email is enough,
which keeps local development and tests simple.

The browser holds a random token in an httpOnly cookie and the database holds only
its hash, so a leaked database can't be used to log in.
"""
import hashlib
import secrets
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import utcnow
from app.core.config import settings
from app.core.errors import AppError, conflict, forbidden
from app.models import User, UserSession
from app.services.supabase import Identity

# Public accounts for trying the app. They never need a password.
DEMO_EMAILS = {"guest@staybnb.demo", "host@staybnb.demo"}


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


def check_email_only_allowed(email: str) -> None:
    """Once real sign-in exists, knowing an email must not be enough."""
    if settings.supabase_auth_enabled and email.lower() not in DEMO_EMAILS:
        raise forbidden("Log in with your password or a social account.")


def user_for_identity(db: Session, identity: Identity) -> User:
    """The account with this verified email, created on first sign-in."""
    user = db.scalar(select(User).where(User.email == identity.email))
    if user is None:
        user = User(email=identity.email, name=identity.name, avatar_url=identity.avatar_url)
        db.add(user)
        db.flush()
    return user


def find_user(db: Session, email: str) -> User:
    check_email_only_allowed(email)
    user = db.scalar(select(User).where(User.email == email.lower()))
    if user is None:
        raise AppError(404, "no_account", "We don't have an account for that email yet.")
    return user


def sign_up(db: Session, email: str, name: str) -> User:
    check_email_only_allowed(email)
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
