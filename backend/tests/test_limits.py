import pytest

from app.core import limits
from app.core.errors import AppError
from app.core.limits import RateLimit


def test_window_slides_and_keys_are_separate(monkeypatch):
    clock = [0.0]
    monkeypatch.setattr(limits, "monotonic", lambda: clock[0])
    limit = RateLimit(2, seconds=60)
    limit.check("a")
    clock[0] = 30
    limit.check("a")
    with pytest.raises(AppError) as error:
        limit.check("a")
    assert error.value.status == 429
    limit.check("b")
    clock[0] = 60  # the first one has left the window, the second hasn't
    limit.check("a")
    with pytest.raises(AppError):
        limit.check("a")


def test_sign_ins_and_messages_are_limited(login, monkeypatch):
    guest = login("guest")
    monkeypatch.setattr(limits.messages, "limit", 2)
    thread = guest.post("conversations", json={"listing_id": 1, "body": "Hello"}).json()["id"]
    codes = [
        guest.post(f"conversations/{thread}/messages", json={"body": "Hi"}).status_code
        for _ in range(2)
    ]
    assert codes == [201, 429]

    monkeypatch.setattr(limits.sign_ins, "limit", 3)  # the fixture used one
    who = {"email": "guest@test.dev"}
    assert [guest.post("auth/login", json=who).status_code for _ in range(3)] == [200, 200, 429]
    elsewhere = guest.post("auth/login", json=who, headers={"x-forwarded-for": "203.0.113.9"})
    assert elsewhere.status_code == 200
