import { WEAPON_IDS, type WeaponId, type WeaponStatusSnapshot } from '@neon-veil/shared';
import { WEAPON_CONFIGS, type WeaponConfig } from '../config/weapons';

interface WeaponAmmoState {
  ammoInMag: number;
  reserveAmmo: number;
}

/**
 * Pure weapon switching, cooldown, ammunition, and reload state manager.
 */
export class WeaponSystem {
  private activeWeaponId: WeaponId = 'pistol';
  private ammoByWeapon: Record<WeaponId, WeaponAmmoState>;
  private lastFireTimeMs = -Infinity;
  private reloadStartTimeMs: number | null = null;
  private reloadDurationMultiplier = 1;

  constructor(reloadDurationMultiplier = 1) {
    this.ammoByWeapon = this.createInitialAmmoMap();
    this.setReloadDurationMultiplier(reloadDurationMultiplier);
  }

  public setReloadDurationMultiplier(multiplier: number): void {
    this.reloadDurationMultiplier = Math.max(0.4, Math.min(1, multiplier));
  }

  public getEffectiveReloadDurationMs(cfg: WeaponConfig = this.getActiveConfig()): number {
    return Math.max(250, Math.round(cfg.reloadDurationMs * this.reloadDurationMultiplier));
  }

  public getActiveConfig(): WeaponConfig {
    return WEAPON_CONFIGS[this.activeWeaponId];
  }

  public getActiveWeaponId(): WeaponId {
    return this.activeWeaponId;
  }

  public switchWeapon(weaponId: WeaponId): boolean {
    if (this.activeWeaponId === weaponId) {
      return false;
    }
    this.activeWeaponId = weaponId;
    // Cancel active reload when swapping weapons so reload timers never leak across slots.
    this.reloadStartTimeMs = null;
    return true;
  }

  public startReload(nowMs: number): boolean {
    if (this.reloadStartTimeMs !== null) {
      return false;
    }
    const cfg = this.getActiveConfig();
    const state = this.ammoByWeapon[this.activeWeaponId];
    if (state.ammoInMag >= cfg.magSize || state.reserveAmmo <= 0) {
      return false;
    }
    this.reloadStartTimeMs = nowMs;
    return true;
  }

  public update(nowMs: number): boolean {
    if (this.reloadStartTimeMs === null) {
      return false;
    }
    const cfg = this.getActiveConfig();
    if (nowMs - this.reloadStartTimeMs < this.getEffectiveReloadDurationMs(cfg)) {
      return false;
    }

    const state = this.ammoByWeapon[this.activeWeaponId];
    const needed = cfg.magSize - state.ammoInMag;
    const loaded = Math.min(needed, state.reserveAmmo);
    state.ammoInMag += loaded;
    state.reserveAmmo -= loaded;
    this.reloadStartTimeMs = null;
    return true;
  }

  public tryFire(nowMs: number): { fired: boolean; config: WeaponConfig; triggeredAutoReload: boolean } {
    this.update(nowMs);
    const cfg = this.getActiveConfig();

    if (this.reloadStartTimeMs !== null) {
      return { fired: false, config: cfg, triggeredAutoReload: false };
    }

    if (nowMs - this.lastFireTimeMs < cfg.fireCooldownMs) {
      return { fired: false, config: cfg, triggeredAutoReload: false };
    }

    const state = this.ammoByWeapon[this.activeWeaponId];
    if (state.ammoInMag <= 0) {
      const triggeredAutoReload = this.startReload(nowMs);
      return { fired: false, config: cfg, triggeredAutoReload };
    }

    state.ammoInMag -= 1;
    this.lastFireTimeMs = nowMs;
    return { fired: true, config: cfg, triggeredAutoReload: false };
  }

  public getSnapshot(nowMs: number): WeaponStatusSnapshot {
    const cfg = this.getActiveConfig();
    const state = this.ammoByWeapon[this.activeWeaponId];
    const isReloading = this.reloadStartTimeMs !== null;
    const effectiveReloadMs = this.getEffectiveReloadDurationMs(cfg);
    const reloadProgress = isReloading
      ? Math.max(0, Math.min(1, (nowMs - this.reloadStartTimeMs!) / effectiveReloadMs))
      : 0;

    return {
      weaponId: cfg.id,
      weaponName: cfg.name,
      slotNumber: cfg.slotNumber,
      ammoInMag: state.ammoInMag,
      magSize: cfg.magSize,
      reserveAmmo: state.reserveAmmo,
      isReloading,
      reloadProgress,
    };
  }

  public reset(): void {
    this.activeWeaponId = 'pistol';
    this.ammoByWeapon = this.createInitialAmmoMap();
    this.lastFireTimeMs = -Infinity;
    this.reloadStartTimeMs = null;
  }

  private createInitialAmmoMap(): Record<WeaponId, WeaponAmmoState> {
    const map = {} as Record<WeaponId, WeaponAmmoState>;
    for (const id of WEAPON_IDS) {
      const cfg = WEAPON_CONFIGS[id];
      map[id] = {
        ammoInMag: cfg.magSize,
        reserveAmmo: cfg.initialReserve,
      };
    }
    return map;
  }
}
