"""Badge rules. Airbnb's Guest favorite formula isn't public; this approximates it."""
from dataclasses import dataclass

MIN_REVIEWS_FOR_RATING = 3
FAVORITE_MIN_REVIEWS = 10


@dataclass(frozen=True)
class HostStats:
    completed_stays: int
    nights_hosted: int
    rating: float | None
    response_rate: int | None  # None if there were no requests to answer
    cancellation_rate: float  # 0.01 means 1%


def superhost_criteria(stats: HostStats) -> dict[str, bool]:
    long_stays = stats.completed_stays >= 3 and stats.nights_hosted >= 100
    return {
        "stays": stats.completed_stays >= 10 or long_stays,
        "rating": stats.rating is not None and stats.rating >= 4.8,
        "response_rate": stats.response_rate is None or stats.response_rate >= 90,
        "cancellation_rate": stats.cancellation_rate < 0.01,
    }


def is_superhost(stats: HostStats) -> bool:
    return all(superhost_criteria(stats).values())


def is_guest_favorite(
    rating: float | None, review_count: int, category_averages: list[float]
) -> bool:
    return (
        rating is not None
        and review_count >= FAVORITE_MIN_REVIEWS
        and rating >= 4.9
        and len(category_averages) == 6
        and min(category_averages) >= 4.8
    )
