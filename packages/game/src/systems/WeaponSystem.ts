import {
  DEFAULT_EQUIPPED_LOADOUT,
  WEAPON_IDS,
  type WeaponId,
  type WeaponStatusSnapshot,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import { buildWeaponConfig, type WeaponConfig } from '../config/weapons';

interface WeaponAmmoState {
  ammoInMag: number;
  reserveAmmo: number;
}

export interface FireAttemptResult {
  fired: boolean;
  config: WeaponConfig;
  triggeredAutoReload: boolean;
}

/**
 * Manages equipped loadout slots (1/2/3), upgraded weapon statistics,
 * fire-rate cooldowns, ammunition magazines, and timed reloads.
 */
export class WeaponSystem {
  private equippedLoadout: [WeaponId | null, WeaponId | null, WeaponId | null];
  private weaponUpgrades: WeaponUpgradesMap;
  private activeSlotIndex = 0;
  private reloadDurationMultiplier: number;
  private lastShotMs: Record<WeaponId, number>;
  private ammoByWeapon!: Record<WeaponId, WeaponAmmoState>;
  private reloadStartedMs: number | null = null;

  constructor(
    reloadDurationMultiplier = 1,
    initialLoadout?: (WeaponId | null)[],
    initialUpgrades?: WeaponUpgradesMap,
  ) {
    this.reloadDurationMultiplier = Math.max(0.3, reloadDurationMultiplier);
    this.equippedLoadout = this.normalizeLoadout(initialLoadout);
    this.weaponUpgrades = { ...(initialUpgrades ?? {}) };
    this.lastShotMs = this.createInitialShotTimestamps();
    this.initAmmoPools();
    this.ensureActiveSlotValid();
  }

  public setReloadDurationMultiplier(multiplier: number): void {
    this.reloadDurationMultiplier = Math.max(0.3, multiplier);
  }

  public setLoadout(
    loadout: (WeaponId | null)[],
    upgrades?: WeaponUpgradesMap,
  ): boolean {
    const previousWeapon = this.getActiveWeaponId();
    this.equippedLoadout = this.normalizeLoadout(loadout);
    if (upgrades) {
      this.weaponUpgrades = { ...upgrades };
    }

    // Clamp or expand magazines cleanly to match newly upgraded capacities
    for (const id of WEAPON_IDS) {
      const cfg = this.getConfigForWeapon(id);
      const ammo = this.ammoByWeapon[id];
      if (ammo.ammoInMag > cfg.magSize) {
        ammo.ammoInMag = cfg.magSize;
      }
      if (ammo.reserveAmmo > cfg.initialReserve) {
        ammo.reserveAmmo = cfg.initialReserve;
      }
    }

    const activeIdxInNewLoadout = this.equippedLoadout.indexOf(previousWeapon);
    if (activeIdxInNewLoadout >= 0) {
      this.activeSlotIndex = activeIdxInNewLoadout;
    } else {
      this.reloadStartedMs = null;
      this.activeSlotIndex = 0;
      this.ensureActiveSlotValid();
    }

    return this.getActiveWeaponId() !== previousWeapon;
  }

  public getEquippedLoadout(): (WeaponId | null)[] {
    return [...this.equippedLoadout];
  }

  public getActiveWeaponId(): WeaponId {
    const candidate = this.equippedLoadout[this.activeSlotIndex];
    if (candidate) {
      return candidate;
    }
    const firstValid = this.equippedLoadout.find((w): w is WeaponId => w !== null);
    return firstValid ?? 'pistol';
  }

  public getActiveSlotNumber(): 1 | 2 | 3 {
    return (this.activeSlotIndex + 1) as 1 | 2 | 3;
  }

  public getConfigForWeapon(weaponId: WeaponId, slotNumber?: 1 | 2 | 3): WeaponConfig {
    return buildWeaponConfig(weaponId, this.weaponUpgrades[weaponId], slotNumber);
  }

  public getActiveConfig(): WeaponConfig {
    return this.getConfigForWeapon(this.getActiveWeaponId(), this.getActiveSlotNumber());
  }

  public switchSlot(slotNumber: 1 | 2 | 3): boolean {
    const targetIdx = slotNumber - 1;
    const targetWeapon = this.equippedLoadout[targetIdx];
    if (!targetWeapon || targetIdx === this.activeSlotIndex) {
      return false;
    }
    this.activeSlotIndex = targetIdx;
    this.reloadStartedMs = null;
    return true;
  }

  public switchWeapon(weaponId: WeaponId): boolean {
    const idx = this.equippedLoadout.indexOf(weaponId);
    if (idx < 0 || idx === this.activeSlotIndex) {
      return false;
    }
    this.activeSlotIndex = idx;
    this.reloadStartedMs = null;
    return true;
  }

  public startReload(nowMs: number): boolean {
    const cfg = this.getActiveConfig();
    const state = this.ammoByWeapon[cfg.id];
    if (this.reloadStartedMs !== null) {
      return false;
    }
    if (state.ammoInMag >= cfg.magSize || state.reserveAmmo <= 0) {
      return false;
    }
    this.reloadStartedMs = nowMs;
    return true;
  }

  public update(nowMs: number): boolean {
    if (this.reloadStartedMs === null) {
      return false;
    }

    const cfg = this.getActiveConfig();
    const elapsed = nowMs - this.reloadStartedMs;
    const effectiveReloadMs = this.getEffectiveReloadDurationMs(cfg);
    if (elapsed < effectiveReloadMs) {
      return false;
    }

    const state = this.ammoByWeapon[cfg.id];
    const needed = cfg.magSize - state.ammoInMag;
    const loaded = Math.min(needed, state.reserveAmmo);
    state.ammoInMag += loaded;
    state.reserveAmmo -= loaded;
    this.reloadStartedMs = null;
    return true;
  }

  public tryFire(nowMs: number): FireAttemptResult {
    const cfg = this.getActiveConfig();
    const state = this.ammoByWeapon[cfg.id];

    if (this.reloadStartedMs !== null) {
      return { fired: false, config: cfg, triggeredAutoReload: false };
    }

    if (state.ammoInMag <= 0) {
      const triggered = this.startReload(nowMs);
      return { fired: false, config: cfg, triggeredAutoReload: triggered };
    }

    if (nowMs - this.lastShotMs[cfg.id] < cfg.fireCooldownMs) {
      return { fired: false, config: cfg, triggeredAutoReload: false };
    }

    state.ammoInMag -= 1;
    this.lastShotMs[cfg.id] = nowMs;
    return { fired: true, config: cfg, triggeredAutoReload: false };
  }

  public getSnapshot(nowMs: number): WeaponStatusSnapshot {
    const cfg = this.getActiveConfig();
    const state = this.ammoByWeapon[cfg.id];
    const effectiveReloadMs = this.getEffectiveReloadDurationMs(cfg);
    const isReloading = this.reloadStartedMs !== null;
    const reloadProgress = isReloading
      ? Math.max(0, Math.min(1, (nowMs - (this.reloadStartedMs ?? nowMs)) / effectiveReloadMs))
      : 0;

    return {
      weaponId: cfg.id,
      weaponName: cfg.name,
      slotNumber: this.getActiveSlotNumber(),
      ammoInMag: state.ammoInMag,
      magSize: cfg.magSize,
      reserveAmmo: state.reserveAmmo,
      isReloading,
      reloadProgress,
      category: cfg.category,
      rarity: cfg.rarity,
      effectiveDamage: cfg.damage,
      effectiveAccuracy: cfg.accuracy,
    };
  }

  public reset(loadout?: (WeaponId | null)[], upgrades?: WeaponUpgradesMap): void {
    if (loadout) {
      this.equippedLoadout = this.normalizeLoadout(loadout);
    }
    if (upgrades) {
      this.weaponUpgrades = { ...upgrades };
    }
    this.activeSlotIndex = 0;
    this.reloadStartedMs = null;
    this.lastShotMs = this.createInitialShotTimestamps();
    this.initAmmoPools();
    this.ensureActiveSlotValid();
  }

  public getEffectiveReloadDurationMs(cfg: WeaponConfig = this.getActiveConfig()): number {
    return Math.max(250, Math.round(cfg.reloadDurationMs * this.reloadDurationMultiplier));
  }

  private normalizeLoadout(
    loadout?: (WeaponId | null)[],
  ): [WeaponId | null, WeaponId | null, WeaponId | null] {
    if (!loadout || loadout.length === 0) {
      return [...DEFAULT_EQUIPPED_LOADOUT];
    }
    const normalized: [WeaponId | null, WeaponId | null, WeaponId | null] = [
      loadout[0] ?? null,
      loadout[1] ?? null,
      loadout[2] ?? null,
    ];
    if (normalized.every((slot) => slot === null)) {
      normalized[0] = 'pistol';
    }
    return normalized;
  }

  private ensureActiveSlotValid(): void {
    if (this.equippedLoadout[this.activeSlotIndex]) {
      return;
    }
    const firstValid = this.equippedLoadout.findIndex((w) => w !== null);
    this.activeSlotIndex = firstValid >= 0 ? firstValid : 0;
  }

  private createInitialShotTimestamps(): Record<WeaponId, number> {
    return WEAPON_IDS.reduce(
      (acc, id) => {
        acc[id] = -Infinity;
        return acc;
      },
      {} as Record<WeaponId, number>,
    );
  }

  private initAmmoPools(): void {
    this.ammoByWeapon = WEAPON_IDS.reduce(
      (acc, id) => {
        const cfg = this.getConfigForWeapon(id);
        acc[id] = {
          ammoInMag: cfg.magSize,
          reserveAmmo: cfg.initialReserve,
        };
        return acc;
      },
      {} as Record<WeaponId, WeaponAmmoState>,
    );
  }
}
