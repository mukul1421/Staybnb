"""Search order. Pure, and documented in ASSUMPTIONS.md.

score = 40 * quality + 20 * popularity + 25 * guest favorite + 15 * affordability
"""
from math import log1p

POPULAR_REVIEW_COUNT = 50
NEUTRAL_RATING = 4.5  # places with too few reviews start in the middle


def score(
    rating: float | None, review_count: int, is_favorite: bool, price: int, median_price: int
) -> float:
    quality = max(0.0, ((rating or NEUTRAL_RATING) - 4) / 1)
    popularity = min(1.0, log1p(review_count) / log1p(POPULAR_REVIEW_COUNT))
    affordability = median_price / (median_price + price) if median_price + price else 0.0
    return 40 * quality + 20 * popularity + 25 * is_favorite + 15 * affordability
