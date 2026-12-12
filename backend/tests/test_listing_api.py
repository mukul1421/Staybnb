from fastapi.testclient import TestClient

from app.main import app
from app.models import Amenity, Listing
from tests.conftest import booking_body, in_days


def found(client, **params):
    response = client.get("listings", params=params)
    assert response.status_code == 200, response.text
    return [item["id"] for item in response.json()["items"]]


def test_search_filters(login, db):
    db.get(Listing, 1).amenities = [Amenity(name="Wifi", group="Internet", icon_key="wifi")]
    db.commit()
    guest = login("guest")
    assert sorted(found(guest)) == [1, 2]
    assert found(guest, location="goa, india") == [1]
    assert found(guest, location="%") == []
    assert found(guest, property_types="Cabin") == [2]
    assert found(guest, amenities=1) == [1]
    assert found(guest, instant_book=True) == [1]
    assert found(guest, max_price=200_000) == [1]
    assert found(guest, adults=5) == []
    assert guest.get("listings/count", params={"min_price": 200_000}).json() == {"count": 1}


def test_search_by_dates_hides_booked_homes_unless_flexible(login):
    guest = login("guest")
    guest.post("bookings", json=booking_body(start=10, nights=3))
    dates = {"checkin": in_days(10), "checkout": in_days(12), "location": "Goa"}
    assert found(guest, **dates) == []
    assert found(guest, **dates, flex_days=3) == [1]
    assert guest.get("listings", params={"checkin": in_days(3)}).status_code == 422


def test_price_filter_uses_stay_total_when_dates_are_set(login):
    guest = login("guest")
    dates = {"checkin": in_days(10), "checkout": in_days(13), "location": "Goa"}
    # 3 nights x 1,000 + 14% service fee = 3,420
    assert found(guest, **dates, max_price=342_000) == [1]
    assert found(guest, **dates, max_price=341_999) == []


def test_detail_hides_address_and_quote_matches_booking(login):
    guest = login("guest")
    assert "address" not in guest.get("listings/1").json()
    body = booking_body()
    quote = guest.get(
        "listings/1/price-quote",
        params={"checkin": body["check_in"], "checkout": body["check_out"], "adults": 2},
    ).json()
    assert quote["error"] is None
    assert guest.post("bookings", json=body).json()["price"] == quote["price"]


def test_host_crud_and_ownership(login, db):
    host, guest = login("host"), login("guest")
    assert guest.get("host/listings").status_code == 403
    guest.post("me/become-host")
    assert guest.patch("host/listings/1", json={"title": "Mine now"}).status_code == 403
    assert guest.delete("host/listings/1").status_code == 403

    draft = host.post("host/listings", json={"title": "New place"}).json()
    url = f"host/listings/{draft['id']}"
    assert draft["status"] == "draft"
    assert host.post(f"{url}/publish").status_code == 422
    assert guest.get(f"listings/{draft['id']}").status_code == 404
    details = {
        "description": "Nice.", "address": "2 Lane", "city": "Pune", "country": "India",
        "lat": 18.5, "lng": 73.8, "base_price": 250_000,
        "photos": [f"https://example.com/{n}.jpg" for n in range(5)],
    }
    assert host.patch(url, json=details).status_code == 200
    assert host.post(f"{url}/publish").json()["status"] == "listed"
    assert found(guest, location="Pune") == [draft["id"]]
    assert host.patch(url, json={"photos": []}).status_code == 422
    assert len(host.get(url).json()["photos"]) == 5
    assert host.patch(url, json={"photos": ["javascript:alert(1)"]}).status_code == 422
    assert host.delete(url).status_code == 204
    assert found(guest, location="Pune") == []


def test_listing_with_open_booking_cannot_be_deleted(login):
    login("guest").post("bookings", json=booking_body())
    assert login("host").delete("host/listings/1").status_code == 409


def test_calendar_edit_splits_existing_blocks(login):
    host = login("host")

    def edit(start, end, **changes):
        body = {"start": in_days(start).isoformat(), "end": in_days(end).isoformat()}
        return host.put("host/listings/1/calendar", json=body | changes).status_code

    assert edit(10, 20, is_blocked=True) == 204
    assert edit(14, 16, price=555_500) == 204
    days = host.get(
        "host/listings/1/calendar", params={"start": in_days(10), "end": in_days(20)}
    ).json()
    assert [d["is_blocked"] for d in days] == [True] * 4 + [False] * 2 + [True] * 4
    assert days[4]["price"] == 555_500
    assert login("guest").post(
        "bookings", json=booking_body(start=14, nights=2)
    ).status_code == 201
    assert edit(13, 15, is_blocked=True) == 409


def test_wishlists(login):
    guest, other = login("guest"), login("other")
    wishlist = guest.post("wishlists", json={"name": "Beach"}).json()
    url = f"wishlists/{wishlist['id']}"
    for _ in range(2):
        assert guest.post(f"{url}/items", json={"listing_id": 1}).status_code == 204
    assert guest.get("wishlists").json()[0]["listing_ids"] == [1]
    assert other.get(url).status_code == 404
    shared = other.get(f"wishlists/shared/{wishlist['share_token']}").json()
    assert shared["share_token"] is None and len(shared["items"]) == 1
    assert guest.delete(f"{url}/items/1").status_code == 204
    assert guest.get(url).json()["items"] == []


def test_auth(db):
    client = TestClient(app, base_url="http://testserver/api/v1")
    assert client.get("me").json() is None
    assert client.get("bookings/me").status_code == 401
    assert client.post("auth/login", json={"email": "new@test.dev"}).status_code == 404
    new_user = {"email": "new@test.dev", "name": "New"}
    assert client.post("auth/signup", json=new_user).status_code == 201
    assert client.get("me").json()["name"] == "New"
    client.post("auth/logout")
    assert client.get("me").json() is None


def test_upload_checks_file_contents(login):
    host = login("host")
    bad = {"file": ("photo.png", b"<script>alert(1)</script>")}
    assert host.post("host/uploads", files=bad).status_code == 422
