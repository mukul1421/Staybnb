"""Each test gets its own small database: one host, two guests, two listings."""
from collections.abc import Callable, Iterator
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.core import db as core_db
from app.core import limits
from app.core.clock import local_today
from app.core.config import settings
from app.core.db import Base, build_engine
from app.main import app
from app.models import Listing, ListingPhoto, User

Login = Callable[[str], TestClient]


def in_days(days: int) -> date:
    return local_today("Asia/Kolkata") + timedelta(days=days)


def make_listing(host: User, **changes) -> Listing:
    fields = {
        "title": "Test home", "description": "A home.", "status": "listed", "address": "1 Lane",
        "city": "Goa", "region": "Goa", "country": "India", "lat": 15.5, "lng": 73.7,
        "max_guests": 4, "base_price": 100_000, "instant_book": True,
    }
    photos = [ListingPhoto(url=f"https://example.com/{n}.jpg", position=n) for n in range(5)]
    return Listing(host=host, photos=photos, **(fields | changes))


@pytest.fixture(autouse=True)
def supabase_off(monkeypatch) -> None:
    """Tests must not depend on the developer's own .env, or call a real project."""
    for name in ("supabase_url", "supabase_publishable_key", "supabase_secret_key"):
        monkeypatch.setattr(settings, name, "")
    monkeypatch.setattr(settings, "supabase_bucket", "photos")


@pytest.fixture(autouse=True)
def fresh_limits() -> None:
    limits.sign_ins.reset()
    limits.messages.reset()


@pytest.fixture
def db(tmp_path, monkeypatch) -> Iterator[Session]:
    engine = build_engine(f"sqlite:///{(tmp_path / 'test.db').as_posix()}")
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    monkeypatch.setattr(core_db, "SessionLocal", factory)
    Base.metadata.create_all(engine)
    with factory() as session:
        host = User(name="Hana Host", email="host@test.dev", is_host=True)
        session.add_all([
            User(name="Gus Guest", email="guest@test.dev"),
            User(name="Other Person", email="other@test.dev"),
            make_listing(host),
            make_listing(
                host, title="Request home", city="Manali", region="Himachal", base_price=300_000,
                instant_book=False, property_type="Cabin",
            ),
        ])
        session.commit()
        yield session
    engine.dispose()


@pytest.fixture
def login(db) -> Login:
    """login("guest") returns a client signed in as guest@test.dev."""

    def sign_in(name: str) -> TestClient:
        client = TestClient(app, base_url="http://testserver/api/v1")
        assert client.post("auth/login", json={"email": f"{name}@test.dev"}).status_code == 200
        return client

    return sign_in


def booking_body(listing_id: int = 1, start: int = 10, nights: int = 3, **changes) -> dict:
    return {
        "listing_id": listing_id, "check_in": in_days(start).isoformat(),
        "check_out": in_days(start + nights).isoformat(), "adults": 2, "card_last4": "4242",
    } | changes
