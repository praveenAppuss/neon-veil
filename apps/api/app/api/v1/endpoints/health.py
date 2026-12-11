from fastapi import APIRouter, Depends

from app.api.deps import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.health_service import get_health_status

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="API and database health status")
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Confirms the FastAPI service is running and reports honest DB connectivity."""
    return get_health_status(settings)
