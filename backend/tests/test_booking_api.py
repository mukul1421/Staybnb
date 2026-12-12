from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

from app.core.clock import utcnow
from app.models import Booking, Listing
from tests.conftest import booking_body, in_days


def busy_starts(client, listing_id=1):
    busy = client.get(f"listings/{listing_id}/availability").json()["busy"]
    return [item["start"] for item in busy]


def test_instant_booking_confirms_blocks_dates_and_shows_in_trips(login):
    guest = login("guest")
    response = guest.post("bookings", json=booking_body())
    assert response.status_code == 201
    booking = response.json()
    assert booking["status"] == "confirmed"
    assert booking["address"] == "1 Lane"
    assert booking["host_payout"] is None
    assert busy_starts(guest) == [in_days(10).isoformat()]
    trips = guest.get("bookings/me", params={"tab": "upcoming"}).json()
    assert [t["confirmation_code"] for t in trips] == [booking["confirmation_code"]]


def test_overlap_rejected_but_same_day_turnover_allowed(login):
    guest = login("guest")
    assert guest.post("bookings", json=booking_body(start=10, nights=3)).status_code == 201
    clash = guest.post("bookings", json=booking_body(start=12, nights=3))
    assert clash.status_code == 409
    assert clash.json()["error"]["message"] == "Those dates are no longer available."
    assert guest.post("bookings", json=booking_body(start=13, nights=2)).status_code == 201


def test_only_one_of_many_simultaneous_bookings_wins(login):
    clients = [login(name) for name in ("guest", "other") * 4]
    with ThreadPoolExecutor(8) as pool:
        codes = list(pool.map(lambda c: c.post("bookings", json=booking_body()).status_code, clients))
    assert sorted(codes) == [201] + [409] * 7


def test_booking_validation(login):
    guest = login("guest")
    for changes, code in (
        ({"adults": 5}, "too_many_guests"),
        ({"pets": 1}, "no_pets"),
        ({"check_in": in_days(-2).isoformat()}, "past_dates"),
    ):
        response = guest.post("bookings", json=booking_body(**changes))
        assert (response.status_code, response.json()["error"]["code"]) == (422, code)
    assert login("host").post("bookings", json=booking_body()).status_code == 422


def test_request_is_held_then_accepted(login):
    guest, host = login("guest"), login("host")
    code = guest.post("bookings", json=booking_body(2)).json()["confirmation_code"]
    pending = guest.get(f"bookings/{code}").json()
    assert pending["status"] == "pending" and pending["address"] is None
    assert busy_starts(guest, 2)
    assert len(host.get("host/today").json()["pending"]) == 1
    assert host.post(f"host/bookings/{code}/accept").json()["status"] == "confirmed"
    assert host.post(f"host/bookings/{code}/accept").status_code == 409


def test_decline_and_expiry_release_dates(login, db):
    guest, host = login("guest"), login("host")
    code = guest.post("bookings", json=booking_body(2)).json()["confirmation_code"]
    host.post(f"host/bookings/{code}/decline", json={"reason": "Maintenance"})
    assert busy_starts(guest, 2) == []

    code = guest.post("bookings", json=booking_body(2)).json()["confirmation_code"]
    db.query(Booking).filter_by(confirmation_code=code).update(
        {"expires_at": utcnow() - timedelta(minutes=1)}
    )
    db.commit()
    assert busy_starts(guest, 2) == []
    assert guest.get(f"bookings/{code}").json()["status"] == "expired"
    assert host.post(f"host/bookings/{code}/accept").status_code == 409


def test_cancel_refund_matches_preview_and_frees_dates(login):
    guest = login("guest")
    booking = guest.post("bookings", json=booking_body()).json()
    code = booking["confirmation_code"]
    preview = guest.get(f"bookings/{code}/cancel-preview").json()
    assert preview["is_full"] and preview["refund"] == booking["price"]["total"]
    cancelled = guest.post(f"bookings/{code}/cancel").json()
    assert cancelled["refund_amount"] == preview["refund"]
    assert busy_starts(guest) == []
    assert guest.post(f"bookings/{code}/cancel").status_code == 409


def test_bookings_are_private(login):
    code = login("guest").post("bookings", json=booking_body()).json()["confirmation_code"]
    other = login("other")
    assert other.get(f"bookings/{code}").status_code == 404
    assert other.post(f"bookings/{code}/cancel").status_code == 404


def test_promo_is_used_and_given_back(login, db):
    db.get(Listing, 2).new_listing_promo_remaining = 1
    db.commit()
    guest = login("guest")
    first = guest.post("bookings", json=booking_body(2)).json()
    assert first["price"]["discount_label"] == "New listing promotion"
    second = guest.post("bookings", json=booking_body(2, start=20)).json()
    assert second["price"]["discount"] == 0
    guest.post(f"bookings/{first['confirmation_code']}/cancel")
    third = guest.post("bookings", json=booking_body(2, start=30)).json()
    assert third["price"]["discount"] > 0


def test_review_is_hidden_until_host_also_reviews(login, db):
    guest, host = login("guest"), login("host")
    code = guest.post("bookings", json=booking_body()).json()["confirmation_code"]
    scores = dict.fromkeys(
        ("overall", "cleanliness", "accuracy", "check_in", "communication", "location", "value"), 5
    )
    review = {**scores, "body": "Lovely and quiet place."}
    assert guest.post(f"bookings/{code}/review", json=review).status_code == 409

    db.query(Booking).update({"check_in": in_days(-5), "check_out": in_days(-2)})
    db.commit()
    assert guest.get(f"bookings/{code}").json()["can_review"]
    assert guest.post(f"bookings/{code}/review", json=review).status_code == 204
    assert guest.post(f"bookings/{code}/review", json=review).status_code == 409
    assert guest.get("listings/1/reviews").json()["total"] == 0
    host_review = {"overall": 5, "body": "Great guest, very tidy."}
    assert host.post(f"host/bookings/{code}/review", json=host_review).status_code == 204
    assert guest.get("listings/1/reviews").json()["total"] == 1


def test_review_window_closes_after_14_days(login, db):
    guest = login("guest")
    code = guest.post("bookings", json=booking_body()).json()["confirmation_code"]
    db.query(Booking).update({"check_in": in_days(-20), "check_out": in_days(-16)})
    db.commit()
    assert not guest.get(f"bookings/{code}").json()["can_review"]
