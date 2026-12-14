from fastapi import APIRouter

from app.api.v1.endpoints import achievements, admin, auth, health, leaderboard, multiplayer, progression

api_v1_router = APIRouter()
api_v1_router.include_router(achievements.router)
api_v1_router.include_router(admin.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(health.router)
api_v1_router.include_router(leaderboard.router)
api_v1_router.include_router(progression.router)
api_v1_router.include_router(multiplayer.router)
