from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


RankTierLiteral = Literal[
    "bronze",
    "silver",
    "gold",
    "platinum",
    "cyber_diamond",
    "apex_signal",
]


class CompetitiveSeasonSchema(BaseModel):
    seasonNumber: int
    code: str
    title: str
    isActive: bool
    baseRating: int
    ratingFloor: int
    startsAt: str
    endsAt: str | None = None


class RankedMatchHistoryItemSchema(BaseModel):
    sessionId: str
    missionId: str
    outcome: Literal["win", "loss"]
    ratingBefore: int
    ratingAfter: int
    ratingDelta: int
    tierAfter: RankTierLiteral
    damageDealt: int
    eliminations: int
    verifiedByServer: bool
    createdAt: str


class PlayerCompetitiveSummarySchema(BaseModel):
    season: CompetitiveSeasonSchema
    rating: int
    peakRating: int
    tier: RankTierLiteral
    wins: int
    losses: int
    matchesPlayed: int
    winStreak: int
    lastRatingDelta: int
    recentMatches: list[RankedMatchHistoryItemSchema]


class SecurityEventItemSchema(BaseModel):
    id: int
    userId: int | None
    profileKey: str
    eventType: str
    severity: str
    suspicionPoints: int
    actionTaken: str
    details: dict[str, Any]
    createdAt: str


class RestrictedAccountSummarySchema(BaseModel):
    userId: int
    username: str
    role: str
    restrictedUntil: str | None
    restrictionReason: str | None
    recentSuspicionScore: int


class MatchAuditSummarySchema(BaseModel):
    sessionId: str
    roomId: str
    missionId: str
    environmentId: str
    status: str
    verified: bool
    totalTeamEliminations: int
    bossDefeatedId: str | None
    flagsCount: int
    createdAt: str


class ModerationActionItemSchema(BaseModel):
    id: int
    adminUserId: int
    adminUsername: str
    targetUserId: int
    actionType: str
    reason: str
    durationMinutes: int | None
    createdAt: str


class ModerationRestrictRequestSchema(BaseModel):
    target_user_id: int = Field(ge=1)
    duration_minutes: int = Field(default=60, ge=5, le=43200)
    reason: str = Field(min_length=4, max_length=255)


class ModerationLiftRequestSchema(BaseModel):
    target_user_id: int = Field(ge=1)
    reason: str = Field(min_length=4, max_length=255)


class PlayerSecuritySummarySchema(BaseModel):
    account: RestrictedAccountSummarySchema
    recentEvents: list[SecurityEventItemSchema]
    moderationActions: list[ModerationActionItemSchema]


class AdminSecurityOverviewResponseSchema(BaseModel):
    totalSecurityEvents: int
    flaggedMatchesCount: int
    restrictedAccountsCount: int
    securityEvents: list[SecurityEventItemSchema]
    restrictedAccounts: list[RestrictedAccountSummarySchema]
    matchAudits: list[MatchAuditSummarySchema]
    moderationActions: list[ModerationActionItemSchema]
