import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_CATALOG,
  ACHIEVEMENT_CATEGORIES,
  API_PATHS_ACHIEVEMENTS,
  API_PATHS_LEADERBOARD,
  LEADERBOARD_CATEGORY_META,
  computeLevelProgress,
  computePlayerAttributes,
  createDefaultSkillLevels,
  evaluateLocalAchievementsPreview,
  getAchievementSpec,
  isValidAchievementCategory,
  isValidLeaderboardCategory,
} from '../src';

describe('Stage 13 Shared Achievement & Leaderboard Contracts', () => {
  it('defines configurable achievement catalog covering all 7 categories and valid leaderboard metadata', () => {
    expect(API_PATHS_ACHIEVEMENTS.list).toBe('/achievements');
    expect(API_PATHS_LEADERBOARD.list).toBe('/leaderboard');

    const representedCategories = new Set(ACHIEVEMENT_CATALOG.map((item) => item.category));
    for (const cat of ACHIEVEMENT_CATEGORIES) {
      expect(representedCategories.has(cat)).toBe(true);
      expect(isValidAchievementCategory(cat)).toBe(true);
    }
    expect(isValidAchievementCategory('fake_cat')).toBe(false);

    expect(getAchievementSpec('first_blood')?.xpReward).toBe(50);
    expect(getAchievementSpec('apex_protocol')?.rarity).toBe('legendary');

    expect(isValidLeaderboardCategory('total_xp')).toBe(true);
    expect(isValidLeaderboardCategory('multiplayer_victories')).toBe(true);
    expect(LEADERBOARD_CATEGORY_META.multiplayer_victories.available).toBe(false);
    expect(isValidLeaderboardCategory('cheat_rank')).toBe(false);
  });

  it('evaluates local achievement preview progress cleanly from progression state', () => {
    const skills = createDefaultSkillLevels();
    const preview = evaluateLocalAchievementsPreview({
      totalXp: 1500,
      level: 5,
      currentLevelXp: computeLevelProgress(1500).currentLevelXp,
      xpForNextLevel: computeLevelProgress(1500).xpForNextLevel,
      upgradePoints: 4,
      skillLevels: skills,
      attributes: computePlayerAttributes(skills),
      completedMissionIds: ['mission-01-signal-breach', 'mission-11-warden-citadel'],
      currentMissionId: 'mission-03-sublevel-tap',
      missionsCompletedCount: 2,
      totalEliminations: 25,
      weaponCredits: 300,
      ownedWeaponIds: ['pistol', 'assault_rifle', 'energy_weapon', 'pulse_smg'],
      equippedLoadout: ['pistol', 'assault_rifle', 'energy_weapon'],
      weaponUpgrades: {
        pistol: {
          damage: 3,
          fire_rate: 2,
          magazine: 0,
          reload_speed: 0,
          accuracy: 0,
          recoil_control: 0,
        },
      },
      weaponUnlockHistory: [],
      unlockedEnvironmentIds: ['neon_city', 'underground_sector', 'industrial_zone'],
      unlockedMissionIds: ['mission-01-signal-breach'],
      defeatedBossIds: ['the_warden'],
    });

    const firstBlood = preview.achievements.find((a) => a.id === 'first_blood');
    const unstoppable = preview.achievements.find((a) => a.id === 'unstoppable_hunter');
    const bossSlayer = preview.achievements.find((a) => a.id === 'boss_slayer');
    const weaponSpec = preview.achievements.find((a) => a.id === 'weapon_specialist');
    const teamPlayer = preview.achievements.find((a) => a.id === 'team_player');

    expect(firstBlood?.unlocked).toBe(true);
    expect(unstoppable?.unlocked).toBe(false);
    expect(unstoppable?.progressValue).toBe(25);
    expect(bossSlayer?.unlocked).toBe(true);
    expect(weaponSpec?.unlocked).toBe(true);
    expect(teamPlayer?.unlocked).toBe(false);
  });
});
