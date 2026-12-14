from __future__ import annotations

import threading
import time
from collections import defaultdict, deque

from fastapi import Request, status

from app.core.exceptions import AppError


class SlidingWindowRateLimiter:
    """Lightweight per-client sliding-window rate limiter for protected API routes."""

    def __init__(self, max_requests: int = 120, window_seconds: int = 60) -> None:
        self.max_requests = max(1, max_requests)
        self.window_seconds = max(1, window_seconds)
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            # Reclaim stale client buckets periodically to keep memory bounded.
            if len(self._buckets) > 2048:
                stale_keys = [
                    k for k, q in self._buckets.items() if not q or q[-1] <= cutoff
                ]
                for stale_key in stale_keys:
                    del self._buckets[stale_key]

            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise AppError(
                    message="Rate limit exceeded. Please wait before retrying.",
                    code="RATE_LIMIT_EXCEEDED",
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            bucket.append(now)


def enforce_rate_limit(request: Request) -> None:
    limiter: SlidingWindowRateLimiter | None = getattr(
        request.app.state, "rate_limiter", None
    )
    if limiter is None:
        return
    auth = request.headers.get("authorization", "")
    client_host = request.client.host if request.client else "unknown"
    bucket_key = f"{client_host}:{request.url.path}:{hash(auth) if auth else 'anon'}"
    limiter.check(bucket_key)
