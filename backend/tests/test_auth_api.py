import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app
from app.models import User

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20
GOOGLE_USER = {
    "email": "New.Person@gmail.com", "email_confirmed_at": "2026-01-01T00:00:00Z",
    "user_metadata": {"full_name": "New Person", "avatar_url": "https://example.com/me.jpg"},
}


@pytest.fixture
def client(db) -> TestClient:
    return TestClient(app, base_url="http://testserver/api/v1")


@pytest.fixture
def supabase(monkeypatch) -> dict:
    """Turns Supabase on and answers its user endpoint with whatever the test sets."""
    monkeypatch.setattr(settings, "supabase_url", "https://project.supabase.co")
    monkeypatch.setattr(settings, "supabase_publishable_key", "public-key")
    answer = {"status": 200, "json": GOOGLE_USER}

    def get(url: str, headers: dict, timeout: float) -> httpx.Response:
        assert url == "https://project.supabase.co/auth/v1/user"
        assert headers == {"apikey": "public-key", "Authorization": "Bearer the-token"}
        return httpx.Response(answer["status"], json=answer["json"])

    monkeypatch.setattr(httpx, "get", get)
    return answer


def sign_in(client):
    return client.post("auth/supabase", json={"access_token": "the-token"})


def test_first_social_sign_in_creates_an_account_and_the_next_reuses_it(client, supabase):
    first = sign_in(client).json()
    assert (first["email"], first["name"]) == ("new.person@gmail.com", "New Person")
    assert client.get("me").json()["id"] == first["id"]
    assert sign_in(client).json()["id"] == first["id"]


@pytest.mark.parametrize(
    ("status", "changes", "expected"),
    [(401, {}, 401), (500, {}, 503), (200, {"email_confirmed_at": None}, 403)],
)
def test_bad_sign_ins_are_refused(client, supabase, status, changes, expected):
    supabase |= {"status": status, "json": GOOGLE_USER | changes}
    assert sign_in(client).status_code == expected
    assert client.get("me").json() is None


def test_email_alone_stops_working_once_supabase_is_on(client, db, supabase):
    db.add(User(name="Demo", email="guest@staybnb.demo"))
    db.commit()
    assert client.post("auth/login", json={"email": "host@test.dev"}).status_code == 403
    new = {"email": "x@test.dev", "name": "X"}
    assert client.post("auth/signup", json=new).status_code == 403
    assert client.post("auth/login", json={"email": "guest@staybnb.demo"}).status_code == 200


def test_social_sign_in_is_off_by_default(client):
    assert sign_in(client).status_code == 404


def test_edit_profile(login, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "upload_dir", tmp_path)
    guest = login("guest")
    profile = {"name": " Gus G ", "bio": "Likes trains.", "languages": ["English"]}
    assert guest.patch("me", json=profile).json()["name"] == "Gus G"
    assert guest.patch("me", json=profile | {"name": " "}).status_code == 422
    avatar = guest.post("me/avatar", files={"file": ("me.png", PNG)}).json()["avatar_url"]
    assert avatar.startswith("/api/v1/uploads/")
    assert guest.post("me/avatar", files={"file": ("me.png", b"not a photo")}).status_code == 422


def test_photos_go_to_supabase_when_configured(login, monkeypatch):
    sent = {}

    def post(url: str, content: bytes, headers: dict, timeout: float) -> httpx.Response:
        sent.update(url=url, content=content, type=headers["Content-Type"])
        return httpx.Response(200, json={}, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", post)
    monkeypatch.setattr(settings, "supabase_url", "https://project.supabase.co")
    monkeypatch.setattr(settings, "supabase_secret_key", "secret")
    url = login("host").post("host/uploads", files={"file": ("a.png", PNG)}).json()["url"]
    name = url.rsplit("/", 1)[1]
    assert url == f"https://project.supabase.co/storage/v1/object/public/photos/{name}"
    assert sent == {
        "url": f"https://project.supabase.co/storage/v1/object/photos/{name}",
        "content": PNG, "type": "image/png",
    }
