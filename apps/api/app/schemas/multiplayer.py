from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class MultiplayerPlayerIdentitySchema(BaseModel):
    playerId: str
    displayName: str
    isAuthenticated: bool
    isReady: bool
    isHost: bool
    joinedAt: str
    level: int = 1


class MultiplayerRoomInfoSchema(BaseModel):
    roomId: str
    name: str
    environmentId: str
    missionId: str
    hostPlayerId: str
    capacity: int
    playerCount: int
    status: Literal["waiting", "in_progress", "closed"]
    sessionState: Literal["idle", "lobby", "countdown", "active", "ended"]
    players: list[MultiplayerPlayerIdentitySchema]
    createdAt: str


class MultiplayerPresenceEntrySchema(BaseModel):
    playerId: str
    displayName: str
    status: Literal["online", "in_lobby", "in_match", "offline"]
    roomId: str | None = None


class MultiplayerPresenceSnapshotSchema(BaseModel):
    onlinePlayers: int
    activeRooms: int
    players: list[MultiplayerPresenceEntrySchema]


class MultiplayerStatusResponse(BaseModel):
    status: Literal["online", "degraded"] = "online"
    transport: Literal["websocket"] = "websocket"
    websocketPath: str = "/api/v1/multiplayer/ws"
    onlinePlayers: int
    activeRooms: int
    minCapacity: int = 2
    maxCapacity: int = 4


class MultiplayerRoomsListResponse(BaseModel):
    rooms: list[MultiplayerRoomInfoSchema]
    presence: MultiplayerPresenceSnapshotSchema


class CreateRoomPayloadSchema(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    environmentId: str = Field(min_length=1, max_length=48)
    missionId: str = Field(min_length=1, max_length=96)
    capacity: int = Field(ge=2, le=4)


class CoopClaimRewardRequestSchema(BaseModel):
    session_id: str = Field(min_length=1, max_length=64)


class CoopClaimRewardResponseSchema(BaseModel):
    sessionId: str
    claimed: bool
    xpEarned: int
    creditsEarned: int
    newTotalXp: int
    newLevel: int
    multiplayerVictories: int


class CoopMatchHistoryEntrySchema(BaseModel):
    sessionId: str
    missionId: str
    xpEarned: int
    creditsEarned: int
    damageDealt: int
    eliminations: int
    completedAt: str


class CoopMatchHistoryResponseSchema(BaseModel):
    entries: list[CoopMatchHistoryEntrySchema]
