import { describe, expect, it } from 'vitest';
import {
  ENVIRONMENT_CATALOG,
  ENVIRONMENT_IDS,
  WORLD_MISSION_METADATA,
  evaluateEnvironmentUnlocks,
  evaluateMissionUnlocks,
  getMissionsForEnvironment,
  type EnvironmentId,
} from '@neon-veil/shared';
import { MISSION_CATALOG, getMissionConfig } from '../src/config/missions';
import {
  ENVIRONMENT_MAPS,
  clampToEnvironmentBounds,
  getEnvironmentColliders,
  getEnvironmentMap,
  isPointInRect,
} from '../src/world/environments';

describe('Stage 9 Multi-Environment Architecture and Mission Catalogue', () => {
  it('defines all five distinct cyberpunk environments with valid geometry, hazards, and security doors', () => {
    for (const envId of ENVIRONMENT_IDS) {
      const spec = ENVIRONMENT_CATALOG[envId];
      const map = ENVIRONMENT_MAPS[envId];
      expect(spec).toBeDefined();
      expect(map).toBeDefined();
      expect(map.worldWidth).toBeGreaterThanOrEqual(2000);
      expect(map.worldHeight).toBeGreaterThanOrEqual(1400);
      expect(map.hazards.length).toBeGreaterThanOrEqual(1);
      expect(map.securityDoors.length).toBeGreaterThanOrEqual(1);

      const colliders = getEnvironmentColliders(envId);
      expect(colliders.length).toBeGreaterThanOrEqual(6);

      // Verify playerSpawn is never embedded inside a static wall/building collider
      const spawnBlocked = colliders.some((rect) =>
        isPointInRect(map.playerSpawn.x, map.playerSpawn.y, rect),
      );
      expect(spawnBlocked).toBe(false);
    }

    const clamped = clampToEnvironmentBounds('underground_sector', 9999, -50, 16);
    expect(clamped.x).toBe(ENVIRONMENT_MAPS.underground_sector.worldWidth - 16);
    expect(clamped.y).toBe(16);
  });

  it('provides 12 playable missions mapped across all 5 environments including optional side ops & boss raids', () => {
    expect(WORLD_MISSION_METADATA.length).toBe(12);

    const optionalCount = WORLD_MISSION_METADATA.filter((m) => m.isOptional).length;
    expect(optionalCount).toBe(6);

    for (const envId of ENVIRONMENT_IDS) {
      const envMissions = getMissionsForEnvironment(envId);
      expect(envMissions.length).toBeGreaterThanOrEqual(2);
    }

    for (const meta of WORLD_MISSION_METADATA) {
      const runtimeCfg = getMissionConfig(meta.id);
      expect(runtimeCfg.id).toBe(meta.id);
      expect(runtimeCfg.environmentId).toBe(meta.environmentId);
      expect(runtimeCfg.waves.length).toBeGreaterThanOrEqual(1);
      expect(runtimeCfg.objectives.length).toBeGreaterThanOrEqual(1);

      // Ensure collectibles and activation points lie safely within the environment bounds
      const envMap = getEnvironmentMap(meta.environmentId);
      for (const item of runtimeCfg.collectibles) {
        expect(item.x).toBeGreaterThan(0);
        expect(item.x).toBeLessThan(envMap.worldWidth);
        expect(item.y).toBeGreaterThan(0);
        expect(item.y).toBeLessThan(envMap.worldHeight);
      }
      for (const node of runtimeCfg.activationPoints) {
        expect(node.x).toBeGreaterThan(0);
        expect(node.x).toBeLessThan(envMap.worldWidth);
        expect(node.y).toBeGreaterThan(0);
        expect(node.y).toBeLessThan(envMap.worldHeight);
      }
    }

    expect(Object.keys(MISSION_CATALOG).length).toBe(12);
  });

  it('evaluates sequential and level-based environment & mission unlock progression cleanly', () => {
    let unlockedEnvs: EnvironmentId[] = ['neon_city'];
    let unlockedMissions = ['mission-01-signal-breach'];
    const completed: string[] = [];

    // Completing Mission 01 unlocks Mission 02 + Underground Sector + Missions 03 & 04
    completed.push('mission-01-signal-breach');
    unlockedEnvs = [
      ...unlockedEnvs,
      ...evaluateEnvironmentUnlocks({
        unlockedEnvironmentIds: unlockedEnvs,
        completedMissionIds: completed,
        level: 2,
      }),
    ];
    unlockedMissions = [
      ...unlockedMissions,
      ...evaluateMissionUnlocks({
        unlockedEnvironmentIds: unlockedEnvs,
        unlockedMissionIds: unlockedMissions,
        completedMissionIds: completed,
        level: 2,
      }),
    ];

    expect(unlockedEnvs).toContain('underground_sector');
    expect(unlockedMissions).toContain('mission-02-veil-lockdown');
    expect(unlockedMissions).toContain('mission-03-sublevel-tap');
    expect(unlockedMissions).toContain('mission-04-coolant-purge');
    expect(unlockedEnvs).not.toContain('rooftop_district');

    // Completing Mission 05 Vault Extraction at Level 4 unlocks Rooftop District + Mission 06 & Side Op
    completed.push('mission-03-sublevel-tap', 'mission-05-foundry-override', 'mission-07-lab-extraction');
    unlockedEnvs = [
      ...unlockedEnvs,
      ...evaluateEnvironmentUnlocks({
        unlockedEnvironmentIds: unlockedEnvs,
        completedMissionIds: completed,
        level: 4,
      }),
    ];
    unlockedMissions = [
      ...unlockedMissions,
      ...evaluateMissionUnlocks({
        unlockedEnvironmentIds: unlockedEnvs,
        unlockedMissionIds: unlockedMissions,
        completedMissionIds: completed,
        level: 4,
      }),
    ];

    expect(unlockedEnvs).toEqual(ENVIRONMENT_IDS);
    expect(unlockedMissions).toContain('mission-09-last-signal');
    expect(unlockedMissions).toContain('mission-10-skybridge-defense');
  });

  it('detects environmental hazard zone overlap accurately for player coordinates', () => {
    const sublevel = getEnvironmentMap('underground_sector');
    const cryoHazard = sublevel.hazards[0];

    expect(isPointInRect(cryoHazard.x + 20, cryoHazard.y + 20, cryoHazard)).toBe(true);
    expect(isPointInRect(sublevel.playerSpawn.x, sublevel.playerSpawn.y, cryoHazard)).toBe(false);
  });
});
