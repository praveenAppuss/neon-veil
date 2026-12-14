import { describe, expect, it } from 'vitest';
import { ENEMY_ARCHETYPES, FORGOTTEN_DISTRICT_ENEMY_SPAWNS } from '../src/config/enemies';
import { WEAPON_CONFIGS } from '../src/config/weapons';
import { CombatAudioSystem } from '../src/systems/CombatAudioSystem';
import { DamageSystem } from '../src/systems/DamageSystem';
import { HealthSystem } from '../src/systems/HealthSystem';
import { WeaponSystem } from '../src/systems/WeaponSystem';
import { FORGOTTEN_DISTRICT_MAP, getDistrictColliders } from '../src/world/forgottenDistrictMap';
import { hasLineOfSight, selectEnemyBehavior } from '../src/world/lineOfSight';

describe('WeaponSystem', () => {
  it('enforces fire-rate cooldowns, ammo consumption, weapon switching, and reloading', () => {
    const weapons = new WeaponSystem();
    expect(weapons.getActiveWeaponId()).toBe('pistol');

    // First pistol shot succeeds
    const shot1 = weapons.tryFire(1000);
    expect(shot1.fired).toBe(true);
    expect(weapons.getSnapshot(1000).ammoInMag).toBe(WEAPON_CONFIGS.pistol.magSize - 1);

    // Immediate shot inside 300ms cooldown is blocked
    const tooSoon = weapons.tryFire(1100);
    expect(tooSoon.fired).toBe(false);

    // Switch to Assault Rifle (slot 2)
    expect(weapons.switchWeapon('assault_rifle')).toBe(true);
    expect(weapons.getActiveWeaponId()).toBe('assault_rifle');
    const rifleShot = weapons.tryFire(1200);
    expect(rifleShot.fired).toBe(true);
    expect(weapons.getSnapshot(1200).ammoInMag).toBe(WEAPON_CONFIGS.assault_rifle.magSize - 1);

    // Reload Assault Rifle and verify completion after reloadDurationMs
    expect(weapons.startReload(1250)).toBe(true);
    expect(weapons.getSnapshot(1500).isReloading).toBe(true);
    expect(weapons.tryFire(1500).fired).toBe(false);

    const completed = weapons.update(1250 + WEAPON_CONFIGS.assault_rifle.reloadDurationMs);
    expect(completed).toBe(true);
    const afterReload = weapons.getSnapshot(3000);
    expect(afterReload.isReloading).toBe(false);
    expect(afterReload.ammoInMag).toBe(WEAPON_CONFIGS.assault_rifle.magSize);
    expect(afterReload.reserveAmmo).toBe(WEAPON_CONFIGS.assault_rifle.initialReserve - 1);

    // Switch to Energy Weapon (slot 3) and drain magazine to trigger auto-reload
    expect(weapons.switchWeapon('energy_weapon')).toBe(true);
    let now = 4000;
    for (let i = 0; i < WEAPON_CONFIGS.energy_weapon.magSize; i += 1) {
      expect(weapons.tryFire(now).fired).toBe(true);
      now += WEAPON_CONFIGS.energy_weapon.fireCooldownMs + 10;
    }
    const emptyFire = weapons.tryFire(now);
    expect(emptyFire.fired).toBe(false);
    expect(emptyFire.triggeredAutoReload).toBe(true);
  });
});

describe('HealthSystem and DamageSystem', () => {
  it('enforces invulnerability frames and death state cleanly', () => {
    const health = new HealthSystem({ maxHp: 100, invulnerabilityDurationMs: 900 });

    const hit1 = health.takeDamage(35, 1000);
    expect(hit1).toEqual({ applied: true, damage: 35, died: false });
    expect(health.getHp()).toBe(65);
    expect(health.isInvulnerable(1200)).toBe(true);

    // Hit during invulnerability is ignored
    const hit2 = health.takeDamage(35, 1500);
    expect(hit2).toEqual({ applied: false, damage: 0, died: false });

    // Hit after invulnerability expires reduces HP to 0 and flags death
    const hit3 = health.takeDamage(80, 2000);
    expect(hit3).toEqual({ applied: true, damage: 65, died: true });
    expect(health.isDead()).toBe(true);

    health.reset();
    expect(health.getHp()).toBe(100);
    expect(health.isDead()).toBe(false);
  });

  it('applies armor reduction and energy weapon armor piercing', () => {
    const dmg = new DamageSystem();
    const pistolVsHeavy = dmg.calculateDamage(60, 'heavy_unit', 'pistol');
    const energyVsHeavy = dmg.calculateDamage(60, 'heavy_unit', 'energy_weapon');
    expect(energyVsHeavy).toBeGreaterThan(pistolVsHeavy);

    const kb = dmg.computeKnockback(0, 0, 3, 4, 100);
    expect(Math.hypot(kb.vx, kb.vy)).toBeCloseTo(100, 5);
  });
});

describe('Enemy AI, Line of Sight, and District Spawns', () => {
  it('blocks line-of-sight across solid walls and transitions AI states properly', () => {
    const colliders = getDistrictColliders();
    // Line crossing central synth tower (x: 640..1120, y: 80..520) should be blocked
    expect(hasLineOfSight(500, 300, 1200, 300, colliders)).toBe(false);
    // Clear line along west-to-mid main road
    expect(hasLineOfSight(200, 810, 440, 810, colliders)).toBe(true);

    // Outside detection -> returns to patrol
    expect(
      selectEnemyBehavior({
        distanceToPlayer: 520,
        detectionRadius: 340,
        attackRange: 215,
        preferredMinRange: 80,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('patrol');

    // Too close for Cyber Soldier -> retreats to maintain attack distance
    expect(
      selectEnemyBehavior({
        distanceToPlayer: 110,
        detectionRadius: 390,
        attackRange: 295,
        preferredMinRange: 170,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('retreat');

    // Within attack range with clear LOS -> attacks
    expect(
      selectEnemyBehavior({
        distanceToPlayer: 230,
        detectionRadius: 390,
        attackRange: 295,
        preferredMinRange: 170,
        hasLineOfSight: true,
        wasAlerted: true,
      }),
    ).toBe('attack');

    // Blocked by wall -> chases instead of shooting through walls
    expect(
      selectEnemyBehavior({
        distanceToPlayer: 200,
        detectionRadius: 390,
        attackRange: 295,
        preferredMinRange: 170,
        hasLineOfSight: false,
        wasAlerted: true,
      }),
    ).toBe('chase');
  });

  it('places all 3 enemy archetypes at valid non-overlapping district waypoints', () => {
    const colliders = getDistrictColliders();
    const spawn = FORGOTTEN_DISTRICT_MAP.playerSpawn;

    expect(Object.keys(ENEMY_ARCHETYPES).length).toBeGreaterThanOrEqual(7);
    expect(FORGOTTEN_DISTRICT_ENEMY_SPAWNS.length).toBeGreaterThanOrEqual(6);

    for (const enemy of FORGOTTEN_DISTRICT_ENEMY_SPAWNS) {
      const cfg = ENEMY_ARCHETYPES[enemy.archetype];
      for (const wp of enemy.waypoints) {
        // Keep initial player spawn safe
        expect(Math.hypot(wp.x - spawn.x, wp.y - spawn.y)).toBeGreaterThan(360);
        for (const box of colliders) {
          const overlapsX = wp.x + cfg.bodyRadius > box.x && wp.x - cfg.bodyRadius < box.x + box.width;
          const overlapsY = wp.y + cfg.bodyRadius > box.y && wp.y - cfg.bodyRadius < box.y + box.height;
          expect(overlapsX && overlapsY).toBe(false);
        }
      }
    }
  });

  it('tracks combat audio cues cleanly without external audio files', () => {
    const audio = new CombatAudioSystem();
    audio.setVolumes(50, 80);
    expect(audio.getEffectiveSfxGain()).toBeCloseTo(0.4, 5);
    audio.trigger('weapon_fire', 'pistol');
    audio.trigger('enemy_destroyed');
    expect(audio.getRecentEvents()).toHaveLength(2);
  });
});
