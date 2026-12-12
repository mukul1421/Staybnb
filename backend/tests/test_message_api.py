from tests.conftest import booking_body

HELLO = {"listing_id": 1, "body": "Is the sea close?"}


def unread(client):
    return client.get("conversations/unread").json()


def test_guest_and_host_talk(login):
    guest, host = login("guest"), login("host")
    thread_id = guest.post("conversations", json=HELLO).json()["id"]
    assert unread(guest) == {"guest": 0, "host": 0}
    assert unread(host) == {"guest": 0, "host": 1}

    [row] = host.get("conversations", params={"role": "host"}).json()
    assert (row["other_name"], row["last_message"], row["unread"]) == (
        "Gus Guest", HELLO["body"], 1,
    )
    assert host.post(f"conversations/{thread_id}/read").status_code == 204
    assert unread(host)["host"] == 0

    reply = host.post(f"conversations/{thread_id}/messages", json={"body": "Two minutes away."})
    assert reply.status_code == 201
    assert unread(guest)["guest"] == 1
    thread = guest.get(f"conversations/{thread_id}").json()
    assert [m["body"] for m in thread["messages"]] == [HELLO["body"], "Two minutes away."]
    assert thread["other_name"] == "Hana Host"


def test_one_thread_per_guest_and_listing(login):
    guest = login("guest")
    ids = {guest.post("conversations", json=HELLO).json()["id"] for _ in range(2)}
    assert len(ids) == 1
    assert len(guest.get(f"conversations/{ids.pop()}").json()["messages"]) == 2


def test_conversations_are_private(login):
    thread_id = login("guest").post("conversations", json=HELLO).json()["id"]
    stranger = login("other")
    assert stranger.get(f"conversations/{thread_id}").status_code == 404
    assert stranger.post(f"conversations/{thread_id}/read").status_code == 404
    reply = stranger.post(f"conversations/{thread_id}/messages", json={"body": "Hi"})
    assert reply.status_code == 404


def test_invalid_messages(login):
    guest = login("guest")
    assert guest.post("conversations", json=HELLO | {"body": "   "}).status_code == 422
    assert guest.post("conversations", json=HELLO | {"listing_id": 99}).status_code == 404
    assert login("host").post("conversations", json=HELLO).status_code == 422


def test_booking_note_starts_the_thread(login):
    guest, host = login("guest"), login("host")
    booking = guest.post("bookings", json=booking_body(2, message="We have a small car.")).json()
    code = booking["confirmation_code"]
    thread_id = host.post(f"bookings/{code}/conversation").json()["id"]
    thread = host.get(f"conversations/{thread_id}").json()
    assert thread["booking"]["confirmation_code"] == code
    assert [m["body"] for m in thread["messages"]] == ["We have a small car."]
    assert login("other").post(f"bookings/{code}/conversation").status_code == 404
