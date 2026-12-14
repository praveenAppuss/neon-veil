import { describe, expect, it } from 'vitest';
import { BOSS_CATALOG, computeBossPhaseFromRatio } from '@neon-veil/shared';
import { getMissionConfig } from '../src/config/missions';
import { MissionManager } from '../src/systems/MissionManager';
import {
  BossStateTracker,
  computeBossIncomingDamage,
  computeRadialPatternAngles,
  selectBossAbility,
} from '../src/systems/bossLogic';

describe('Stage 11 Multi-Phase Boss Battle Architecture', () => {
  it('tracks THE WARDEN health, phase transitions (1->2->3), shield mitigation, and vulnerability damage', () => {
    const warden = new BossStateTracker('the_warden');
    expect(warden.getPhase()).toBe(1);
    expect(warden.getHp()).toBe(BOSS_CATALOG.the_warden.maxHp);

    // Phase 2 transition at <= 65% HP
    const hit1 = warden.applyDamage(550); // leaves ~900/1450 = 62%
    expect(hit1.applied).toBe(true);
    expect(hit1.previousPhase).toBe(1);
    expect(hit1.newPhase).toBe(2);
    expect(hit1.phaseChanged).toBe(true);
    expect(hit1.defeated).toBe(false);

    // Defensive Shield reduces incoming damage cleanly to 35%
    warden.setShieldState(true, false);
    const shieldedHit = warden.applyDamage(100);
    expect(shieldedHit.finalDamage).toBe(35);

    // Overheat vulnerability window deals 130% damage
    warden.setShieldState(false, true);
    const vulnHit = warden.applyDamage(100);
    expect(vulnHit.finalDamage).toBe(130);

    // Phase 3 transition at <= 35% HP
    warden.setShieldState(false, false);
    const phase3Hit = warden.applyDamage(350);
    expect(phase3Hit.newPhase).toBe(3);
    expect(computeBossPhaseFromRatio(0.35)).toBe(3);

    // Final lethal blow
    const killHit = warden.applyDamage(5000);
    expect(killHit.defeated).toBe(true);
    expect(warden.isDefeated()).toBe(true);
    expect(warden.getHp()).toBe(0);

    // Further hits after defeat are ignored
    expect(warden.applyDamage(100).applied).toBe(false);
  });

  it('selects distinct boss abilities per phase and computes spread volley angles for PHANTOM ZERO', () => {
    expect(selectBossAbility('the_warden', 1, 0, true)).toBe('energy_barrage');
    expect(selectBossAbility('the_warden', 1, 1, true)).toBe('ground_shockwave');
    expect(selectBossAbility('the_warden', 2, 2, true)).toBe('defensive_shield');
    expect(selectBossAbility('the_warden', 3, 1, true)).toBe('area_bombardment');

    expect(selectBossAbility('phantom_zero', 1, 1, true)).toBe('phase_dash');
    expect(selectBossAbility('phantom_zero', 2, 2, true)).toBe('defensive_shield');
    expect(selectBossAbility('phantom_zero', 3, 3, true)).toBe('area_bombardment');

    const angles = computeRadialPatternAngles(0, 5, 0.8);
    expect(angles).toHaveLength(5);
    expect(angles[0]).toBeCloseTo(-0.4, 4);
    expect(angles[2]).toBeCloseTo(0, 4);
    expect(angles[4]).toBeCloseTo(0.4, 4);

    expect(computeBossIncomingDamage(100, { shieldActive: false, vulnerable: false })).toBe(100);
  });

  it('integrates defeat_boss objectives, XP rewards, and duplicate defeat protection into MissionManager', () => {
    const mission = getMissionConfig('mission-11-warden-citadel');
    expect(mission.bossEncounter?.bossId).toBe('the_warden');

    const manager = new MissionManager('mission-11-warden-citadel', 200);
    manager.startMission();

    const completed = manager.recordBossDefeated('the_warden', BOSS_CATALOG.the_warden.xpBonus);
    expect(completed).toBe(true);
    expect(manager.getStatus()).toBe('completed');

    // Duplicate defeat call must not award duplicate XP
    expect(manager.recordBossDefeated('the_warden', BOSS_CATALOG.the_warden.xpBonus)).toBe(false);

    const payload = manager.buildCompletedPayload();
    expect(payload.bossDefeatedId).toBe('the_warden');
    expect(payload.rewards.totalXpEarned).toBe(
      mission.baseMissionXp + BOSS_CATALOG.the_warden.xpBonus,
    );
  });
});
