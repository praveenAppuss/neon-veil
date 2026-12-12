import { describe, expect, it, vi } from 'vitest';
import { ENEMY_ARCHETYPES } from '../src/config/enemies';
import { MISSION_CATALOG, getMissionConfig } from '../src/config/missions';
import { MissionManager, computeLevelFromXp } from '../src/systems/MissionManager';
import { WaveManager } from '../src/systems/WaveManager';
import { getEnvironmentColliders } from '../src/world/environments';

describe('MissionManager and all 5 objective types', () => {
  it('initializes mission metadata, tracks all 5 objective types, and computes rewards on completion', () => {
    const manager = new MissionManager('mission-01-signal-breach', 100);
    const initial = manager.startMission();

    expect(initial.status).toBe('active');
    expect(initial.missionId).toBe('mission-01-signal-breach');
    expect(initial.objectives).toHaveLength(5);

    // 1. reach_location
    expect(manager.updatePlayerPosition(720, 800)).toEqual(['zone-west-checkpoint']);

    // 2. collect_items
    expect(manager.collectItem('core-nw-alley')).toBe(true);
    expect(manager.collectItem('core-nw-alley')).toBe(false); // no double-collect
    expect(manager.collectItem('core-mid-boulevard')).toBe(true);
    expect(manager.collectItem('core-south-alley')).toBe(true);

    // 3. activate_points
    expect(manager.activatePoint('terminal-nw-alley')).toBe(true);
    expect(manager.activatePoint('terminal-courtyard-node')).toBe(true);

    // 4. eliminate
    for (let i = 0; i < 6; i += 1) {
      manager.recordEnemyEliminated();
    }

    // 5. survive_waves -> completes mission
    manager.recordWaveCleared(1, 50);
    manager.recordWaveCleared(2, 75);
    const completed = manager.recordWaveCleared(3, 125);

    expect(completed).toBe(true);
    expect(manager.getStatus()).toBe('completed');

    const payload = manager.buildCompletedPayload();
    // Base (250) + 6 * 25 (150) + waves (50 + 75 + 125 = 250) = 650 XP
    expect(payload.rewards.baseMissionXp).toBe(250);
    expect(payload.rewards.eliminationXp).toBe(150);
    expect(payload.rewards.waveBonusXp).toBe(250);
    expect(payload.rewards.totalXpEarned).toBe(650);
    expect(payload.totalPlayerXp).toBe(750);
    expect(computeLevelFromXp(payload.totalPlayerXp)).toBe(3);
  });

  it('handles mission failure and clean mission restart', () => {
    const manager = new MissionManager('mission-01-signal-breach', 200);
    manager.startMission();
    manager.recordEnemyEliminated();

    const failed = manager.failMission('Neural Integrity Depleted');
    expect(failed).not.toBeNull();
    expect(failed?.reason).toBe('Neural Integrity Depleted');
    expect(failed?.xpEarned).toBe(25);
    expect(manager.getStatus()).toBe('failed');

    // Further events ignored after failure
    expect(manager.collectItem('core-nw-alley')).toBe(false);

    const restarted = manager.restartMission();
    expect(restarted.status).toBe('active');
    expect(restarted.xpEarned).toBe(0);
    expect(restarted.totalPlayerXp).toBe(200);
    expect(restarted.objectives.every((o) => o.current === 0 && !o.completed)).toBe(true);
  });
});

describe('WaveManager progression', () => {
  it('progresses through waves, honors pause during intermissions, and triggers final completion', () => {
    const mission = getMissionConfig('mission-01-signal-breach');
    const spawned: number[] = [];
    const cleared: number[] = [];
    const onAllWavesCompleted = vi.fn();

    const waveManager = new WaveManager(mission.waves, {
      onSpawnWave: (w) => spawned.push(w.waveNumber),
      onWaveCleared: (n) => cleared.push(n),
      onAllWavesCompleted,
    });

    waveManager.start();
    expect(spawned).toEqual([1]);
    expect(waveManager.getSnapshot().status).toBe('active');

    // Defeat all enemies in Wave 1
    for (let i = 0; i < mission.waves[0].enemies.length; i += 1) {
      waveManager.recordEnemyDefeated();
    }
    expect(cleared).toEqual([1]);
    expect(waveManager.getSnapshot().status).toBe('intermission');

    // Paused update must not advance intermission
    waveManager.update(5000, true);
    expect(waveManager.getSnapshot().status).toBe('intermission');

    // Active update advances into Wave 2
    waveManager.update(mission.waves[0].intermissionMs, false);
    expect(spawned).toEqual([1, 2]);
    expect(waveManager.getSnapshot().status).toBe('active');

    // Clear Wave 2 & Wave 3
    for (let i = 0; i < mission.waves[1].enemies.length; i += 1) {
      waveManager.recordEnemyDefeated();
    }
    waveManager.update(mission.waves[1].intermissionMs, false);
    expect(spawned).toEqual([1, 2, 3]);

    for (let i = 0; i < mission.waves[2].enemies.length; i += 1) {
      waveManager.recordEnemyDefeated();
    }
    expect(cleared).toEqual([1, 2, 3]);
    expect(waveManager.getSnapshot().status).toBe('completed');
    expect(onAllWavesCompleted).toHaveBeenCalledTimes(1);
  });
});

describe('Mission spatial placements', () => {
  it('places all collectibles, activation points, and wave spawns clear of solid colliders', () => {
    for (const mission of Object.values(MISSION_CATALOG)) {
      const colliders = getEnvironmentColliders(mission.environmentId);
      for (const item of mission.collectibles) {
        for (const box of colliders) {
          const overlaps =
            item.x + 12 > box.x &&
            item.x - 12 < box.x + box.width &&
            item.y + 12 > box.y &&
            item.y - 12 < box.y + box.height;
          expect(overlaps).toBe(false);
        }
      }

      for (const point of mission.activationPoints) {
        for (const box of colliders) {
          const overlaps =
            point.x + 16 > box.x &&
            point.x - 16 < box.x + box.width &&
            point.y + 16 > box.y &&
            point.y - 16 < box.y + box.height;
          expect(overlaps).toBe(false);
        }
      }

      for (const wave of mission.waves) {
        for (const enemy of wave.enemies) {
          const cfg = ENEMY_ARCHETYPES[enemy.archetype];
          for (const box of colliders) {
            const overlaps =
              enemy.x + cfg.bodyRadius > box.x &&
              enemy.x - cfg.bodyRadius < box.x + box.width &&
              enemy.y + cfg.bodyRadius > box.y &&
              enemy.y - cfg.bodyRadius < box.y + box.height;
            expect(
              overlaps,
              `${mission.id} wave ${wave.waveNumber} ${enemy.archetype} (${enemy.x},${enemy.y}) overlaps ${box.id}`,
            ).toBe(false);
          }
        }
      }
    }
  });
});
