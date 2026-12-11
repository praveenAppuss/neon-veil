from typing import Literal

from pydantic import BaseModel


class DatabaseHealthResponse(BaseModel):
    configured_dialect: str
    connected: bool
    status: Literal["connected", "unavailable"]
    detail: str | None = None


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    timestamp: str
    database: DatabaseHealthResponse
