from datetime import date, timedelta

import pytest

from app.engines.pricing import PricingTerms, quote

MON = date(2027, 1, 4)


def test_itemised_total():
    terms = PricingTerms(base_price=100_000, cleaning_fee=50_000)
    q = quote(terms, MON, MON + timedelta(days=2))
    assert q.nightly_subtotal == 200_000
    assert q.service_fee == 35_000
    assert q.total_before_taxes == 285_000
    assert q.taxes == 34_200
    assert q.total == 319_200
    assert q.host_payout == 250_000 - 6_000


def test_override_beats_weekend_beats_base():
    friday = date(2027, 1, 8)
    saturday = friday + timedelta(days=1)
    terms = PricingTerms(base_price=100, weekend_price=200, overrides={saturday: 500})
    q = quote(terms, friday - timedelta(days=1), friday + timedelta(days=3))
    assert q.nightly_subtotal == 100 + 200 + 500 + 100


@pytest.mark.parametrize(
    ("nights", "promo", "label", "discount"),
    [
        (6, 0, "", 0),
        (7, 0, "Weekly stay discount", 700),
        (28, 0, "Monthly stay discount", 8400),
        (28, 1, "New listing promotion", 5600),
        (7, 1, "New listing promotion", 1400),
    ],
)
def test_one_discount_by_priority(nights, promo, label, discount):
    terms = PricingTerms(
        base_price=1000, weekly_discount_pct=10, monthly_discount_pct=30, promo_remaining=promo
    )
    q = quote(terms, MON, MON + timedelta(days=nights))
    assert (q.discount_label, q.discount) == (label, discount)


def test_extra_guest_fee_is_per_night_and_pet_fee_is_flat():
    terms = PricingTerms(base_price=1000, extra_guest_fee=100, included_guests=2, pet_fee=300)
    q = quote(terms, MON, MON + timedelta(days=3), guests=4, pets=2)
    assert q.extra_guest_fee == 2 * 100 * 3
    assert q.pet_fee == 300


def test_empty_stay_rejected():
    with pytest.raises(ValueError):
        quote(PricingTerms(base_price=1), MON, MON)
