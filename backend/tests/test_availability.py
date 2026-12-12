from datetime import date, timedelta

import pytest

from app.engines.availability import (
    DateRange, StayRules, add_months, busy_ranges, check_stay, is_free, next_open_stay,
)

TODAY = date(2027, 1, 1)
RULES = StayRules(max_guests=4, min_nights=2, max_nights=10, advance_notice_days=1)


def stay(start: int, nights: int) -> DateRange:
    first = TODAY + timedelta(days=start)
    return DateRange(first, first + timedelta(days=nights))


def test_same_day_turnover_allowed():
    taken = [stay(10, 5)]
    assert is_free(stay(15, 2), taken)
    assert is_free(stay(8, 2), taken)
    assert not is_free(stay(14, 2), taken)
    assert not is_free(stay(9, 8), taken)


def test_prep_days_pad_bookings_but_not_blocks():
    busy = busy_ranges([stay(10, 5)], [stay(20, 2)], prep_days=1)
    assert not is_free(stay(15, 2), busy)
    assert is_free(stay(16, 4), busy)
    assert is_free(stay(22, 2), busy)


@pytest.mark.parametrize(
    ("wanted", "guests", "pets", "busy", "expected"),
    [
        (stay(5, 0), 2, 0, [], "invalid_range"),
        (stay(-1, 3), 2, 0, [], "past_dates"),
        (stay(0, 3), 2, 0, [], "advance_notice"),
        (stay(5, 1), 2, 0, [], "min_nights"),
        (stay(5, 11), 2, 0, [], "max_nights"),
        (stay(400, 3), 2, 0, [], "outside_window"),
        (stay(5, 3), 5, 0, [], "too_many_guests"),
        (stay(5, 3), 2, 1, [], "no_pets"),
        (stay(5, 3), 2, 0, [stay(6, 1)], "dates_unavailable"),
        (stay(5, 3), 2, 0, [], None),
    ],
)
def test_first_broken_rule_is_reported(wanted, guests, pets, busy, expected):
    error = check_stay(wanted, RULES, TODAY, guests, pets, busy)
    assert (error.code if error else None) == expected


def test_add_months_clamps_to_month_end():
    assert add_months(date(2027, 1, 31), 1) == date(2027, 2, 28)
    assert add_months(date(2027, 12, 15), 1) == date(2028, 1, 15)


def test_next_open_stay_skips_busy_dates():
    assert next_open_stay(RULES, TODAY, 2, [stay(0, 10)]) == stay(10, 2)
