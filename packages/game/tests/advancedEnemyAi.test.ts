import { describe, expect, it } from 'vitest';
import { ENEMY_ARCHETYPES } from '../src/config/enemies';
import {
  computeObstacleSteeredDirection,
  selectEnemyBehavior,
} from '../src/world/lineOfSight';

describe('Stage 11 State-Based Enemy AI & 5 Archetypes', () => {
  it('supports all nine reusable AI behavior states accurately', () => {
    expect(
      selectEnemyBehavior({
        distanceToPlayer: 200,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
        isDead: true,
      }),
    ).toBe('death');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 200,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
        isStaggered: true,
      }),
    ).toBe('take_damage');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 320,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
        detectionTelegraphActive: true,
      }),
    ).toBe('detection');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 800,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: false,
        wasAlerted: false,
        isIdleAtWaypoint: true,
      }),
    ).toBe('idle');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 800,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: false,
        wasAlerted: false,
      }),
    ).toBe('patrol');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 250,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: false,
        wasAlerted: true,
        hasSearchTarget: true,
        timeSinceLostSightMs: 1200,
      }),
    ).toBe('search');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 350,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('chase');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 200,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('attack');

    expect(
      selectEnemyBehavior({
        distanceToPlayer: 70,
        detectionRadius: 380,
        attackRange: 260,
        preferredMinRange: 100,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('retreat');
  });

  it('provides obstacle flank steering when stuck and balanced combat archetypes', () => {
    const direct = computeObstacleSteeredDirection(0, 0, 100, 0, false);
    expect(direct.vxNorm).toBeCloseTo(1, 4);
    expect(direct.vyNorm).toBeCloseTo(0, 4);

    const flank = computeObstacleSteeredDirection(0, 0, 100, 0, true, 1);
    expect(Math.hypot(flank.vxNorm, flank.vyNorm)).toBeCloseTo(1, 4);
    expect(Math.abs(flank.vyNorm)).toBeGreaterThan(0.75);

    expect(ENEMY_ARCHETYPES.assassin.moveSpeed).toBeGreaterThan(
      ENEMY_ARCHETYPES.cyber_soldier.moveSpeed,
    );
    expect(ENEMY_ARCHETYPES.heavy_guard.maxHp).toBeGreaterThan(
      ENEMY_ARCHETYPES.cyber_soldier.maxHp,
    );
    expect(ENEMY_ARCHETYPES.ranged_hunter.preferredMinRange).toBeGreaterThan(
      ENEMY_ARCHETYPES.assassin.preferredMinRange,
    );
    expect(ENEMY_ARCHETYPES.elite_commander.projectileSpreadCount).toBe(3);
  });
});
