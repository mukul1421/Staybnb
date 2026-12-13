"""Slows down anyone who repeats an action too fast.

Counts are kept in memory, which is enough for our single server. With several
servers they would need a shared store such as Redis.
"""
from collections import deque
from threading import Lock
from time import monotonic

from app.core.errors import AppError

MAX_KEYS = 10_000


class RateLimit:
    """Allows `limit` actions per key in any `seconds`-long window."""

    def __init__(self, limit: int, seconds: int = 60) -> None:
        self.limit = limit
        self.seconds = seconds
        self._times: dict[str, deque[float]] = {}
        self._lock = Lock()  # requests run on several threads

    def check(self, key: str) -> None:
        now = monotonic()
        with self._lock:
            if len(self._times) >= MAX_KEYS:
                self._forget_idle(now)
            times = self._times.setdefault(key, deque())
            while times and times[0] <= now - self.seconds:
                times.popleft()
            if len(times) >= self.limit:
                raise AppError(429, "too_many", "That's a lot at once. Wait a minute and try again.")
            times.append(now)

    def reset(self) -> None:
        with self._lock:
            self._times.clear()

    def _forget_idle(self, now: float) -> None:
        self._times = {k: t for k, t in self._times.items() if t and t[-1] > now - self.seconds}


# Generous, because visitors share the demo accounts.
sign_ins = RateLimit(30)
messages = RateLimit(30)
