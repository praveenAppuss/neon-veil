from __future__ import annotations

from pydantic import BaseModel

from typing import Literal

from app.schemas.ranking import CompetitiveSeasonSchema, RankTierLiteral


AchievementCategoryLiteral = Literal[
    "combat",
    "mission",
    "boss",
    "exploration",
    "weapon",
    "progression",
    "multiplayer",
]

AchievementRarityLiteral = Literal[
    "common",
    "uncommon",
    "rare",
    "epic",
    "legendary",
]

LeaderboardCategoryLiteral = Literal[
    "level",
    "total_xp",
    "missions_completed",
    "bosses_defeated",
    "achievements",
    "competitive_rating",
    "multiplayer_victories",
]


class PlayerAchievementItemSchema(BaseModel):
    id: str
    title: str
    description: str
    category: AchievementCategoryLiteral
    rarity: AchievementRarityLiteral
    conditionLabel: str
    progressValue: int
    targetValue: int
    progressRatio: float
    unlocked: bool
    unlockedAt: str | None = None
    xpReward: int
    xpRewarded: int
    rewardGranted: bool = False


class AchievementClaimRequestSchema(BaseModel):
    achievement_id: str | None = None


class AchievementClaimResponseSchema(BaseModel):
    claimedAchievementIds: list[str]
    xpGranted: int
    newTotalXp: int
    newLevel: int
    achievements: PlayerAchievementsResponseSchema


class PlayerAchievementsResponseSchema(BaseModel):
    totalCount: int
    unlockedCount: int
    completionPercent: int
    totalAchievementXpEarned: int
    achievements: list[PlayerAchievementItemSchema]
    recentUnlocked: list[PlayerAchievementItemSchema]


class LeaderboardEntrySchema(BaseModel):
    rank: int
    username: str
    avatarLabel: str
    level: int
    totalXp: int
    missionsCompleted: int
    bossesDefeated: int
    achievementsUnlocked: int
    multiplayerVictories: int
    metricValue: int
    isCurrentUser: bool
    competitiveRating: int | None = None
    rankTier: RankTierLiteral | None = None
    wins: int | None = None
    losses: int | None = None


class LeaderboardResponseSchema(BaseModel):
    category: LeaderboardCategoryLiteral
    categoryLabel: str
    metricLabel: str
    available: bool
    unavailableReason: str | None = None
    page: int
    pageSize: int
    totalPlayers: int
    totalPages: int
    entries: list[LeaderboardEntrySchema]
    currentPlayer: LeaderboardEntrySchema | None = None
    season: CompetitiveSeasonSchema | None = None
    activeTierFilter: RankTierLiteral | None = None
    awaitingMatchIntegration: bool = False
