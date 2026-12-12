from datetime import datetime, timedelta

import pytest

from app.engines.cancellation import PaidAmounts, calculate_refund

CHECK_IN = datetime(2027, 6, 30, 14)
PAID = PaidAmounts(accommodation=40_000, cleaning_fee=10_000, service_fee=7_000, taxes=5_000)


def refund(policy, days_before, booked_days_before=90):
    return calculate_refund(
        policy,
        PAID,
        nights=4,
        now=CHECK_IN - timedelta(days=days_before),
        confirmed_at=CHECK_IN - timedelta(days=booked_days_before),
        check_in_at=CHECK_IN,
    )


@pytest.mark.parametrize(
    ("policy", "days_before", "accommodation"),
    [
        ("flexible", 1, 40_000),
        ("flexible", 0.5, 30_000),  # first night forfeited
        ("flexible", -1.5, 10_000),  # 2 nights stayed + 1 extra
        ("moderate", 5, 40_000),
        ("moderate", 4, 15_000),  # first night, then half of the rest
        ("moderate", -0.5, 10_000),
        ("limited", 14, 40_000),
        ("limited", 10, 20_000),
        ("limited", 6, 0),
        ("limited", -1, 0),
        ("firm", 30, 40_000),
        ("firm", 20, 20_000),
        ("firm", 6, 0),
        ("firm", -1, 0),
    ],
)
def test_accommodation_refund_per_policy(policy, days_before, accommodation):
    assert refund(policy, days_before).accommodation == accommodation


def test_full_refund_returns_everything():
    result = refund("firm", 31)
    assert result.is_full and result.total == PAID.total


def test_partial_refund_keeps_service_fee_and_prorates_tax():
    result = refund("limited", 10)
    assert result.service_fee == 0
    assert result.taxes == 3_000  # 30,000 of 50,000 refunded


def test_grace_period_needs_a_week_of_lead_time():
    assert refund("firm", 9.5, booked_days_before=10).is_full
    assert not refund("firm", 8.5, booked_days_before=10).is_full
    assert not refund("firm", 5.5, booked_days_before=6).is_full


def test_nothing_left_to_refund_on_last_day():
    assert refund("flexible", -3.5).total == 0
