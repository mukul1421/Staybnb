from dataclasses import replace

from app.engines.badges import HostStats, is_guest_favorite, is_superhost

GOOD = HostStats(10, 30, 4.8, 90, 0.0)


def test_superhost_needs_every_criterion():
    assert is_superhost(GOOD)
    assert is_superhost(replace(GOOD, completed_stays=3, nights_hosted=100))
    for change in (
        {"completed_stays": 9},
        {"rating": 4.79},
        {"rating": None},
        {"response_rate": 89},
        {"cancellation_rate": 0.01},
    ):
        assert not is_superhost(replace(GOOD, **change))


def test_guest_favorite_thresholds():
    assert is_guest_favorite(4.9, 10, [4.8] * 6)
    assert not is_guest_favorite(4.9, 9, [5.0] * 6)
    assert not is_guest_favorite(4.89, 50, [5.0] * 6)
    assert not is_guest_favorite(5.0, 50, [5.0] * 5 + [4.7])
