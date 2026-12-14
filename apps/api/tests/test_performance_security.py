from __future__ import annotations

import asyncio
import time

from fastapi.testclient import TestClient

from app.core.rate_limit import SlidingWindowRateLimiter
from app.db.session import dispose_cached_engines, get_cached_engine
from app.services.multiplayer_service import MultiplayerHub


def test_database_engine_caching_and_disposal() -> None:
    dispose_cached_engines()
    e1 = get_cached_engine("sqlite+pysqlite:///:memory:")
    e2 = get_cached_engine("sqlite+pysqlite:///:memory:")
    assert e1 is e2

    dispose_cached_engines()
    e3 = get_cached_engine("sqlite+pysqlite:///:memory:")
    assert e3 is not e1
    dispose_cached_engines()


def test_rate_limiter_prunes_stale_client_buckets() -> None:
    limiter = SlidingWindowRateLimiter(max_requests=5, window_seconds=1)
    # Seed > 2048 stale buckets with timestamps far in the past
    stale_ts = time.monotonic() - 10
    for idx in range(2060):
        limiter._buckets[f"stale-ip-{idx}"].append(stale_ts)

    limiter.check("active-client")
    assert len(limiter._buckets) == 1
    assert "active-client" in limiter._buckets


def test_multiplayer_hub_shutdown_and_no_secret_leakage(client: TestClient) -> None:
    health = client.get("/api/v1/health").json()
    mp_status = client.get("/api/v1/multiplayer/status").json()
    assert "jwt_secret_key" not in str(health)
    assert "postgres_password" not in str(health)
    assert mp_status["status"] == "online"

    hub = MultiplayerHub()
    asyncio.run(hub.shutdown())
    assert hub.get_status_snapshot()["onlinePlayers"] == 0
    assert hub.get_status_snapshot()["activeRooms"] == 0
