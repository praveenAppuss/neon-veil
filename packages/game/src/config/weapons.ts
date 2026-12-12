import type { WeaponId } from '@neon-veil/shared';

export interface WeaponConfig {
  id: WeaponId;
  slotNumber: 1 | 2 | 3;
  name: string;
  damage: number;
  fireCooldownMs: number;
  magSize: number;
  initialReserve: number;
  reloadDurationMs: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileRangePx: number;
  projectileColor: number;
  trailColor: number;
  muzzleColor: number;
  spreadRad: number;
  automatic: boolean;
}

export const WEAPON_CONFIGS: Record<WeaponId, WeaponConfig> = {
  pistol: {
    id: 'pistol',
    slotNumber: 1,
    name: 'MK-IV Pulse Pistol',
    damage: 26,
    fireCooldownMs: 300,
    magSize: 12,
    initialReserve: 96,
    reloadDurationMs: 1050,
    projectileSpeed: 760,
    projectileRadius: 4,
    projectileRangePx: 640,
    projectileColor: 0x22d3ee,
    trailColor: 0x38bdf8,
    muzzleColor: 0x67e8f9,
    spreadRad: 0.015,
    automatic: false,
  },
  assault_rifle: {
    id: 'assault_rifle',
    slotNumber: 2,
    name: 'VX-9 Carbine',
    damage: 16,
    fireCooldownMs: 115,
    magSize: 30,
    initialReserve: 180,
    reloadDurationMs: 1450,
    projectileSpeed: 860,
    projectileRadius: 3.5,
    projectileRangePx: 720,
    projectileColor: 0x38bdf8,
    trailColor: 0x0ea5e9,
    muzzleColor: 0xfde047,
    spreadRad: 0.055,
    automatic: true,
  },
  energy_weapon: {
    id: 'energy_weapon',
    slotNumber: 3,
    name: 'ARC-7 Plasma Lance',
    damage: 62,
    fireCooldownMs: 740,
    magSize: 6,
    initialReserve: 36,
    reloadDurationMs: 1700,
    projectileSpeed: 640,
    projectileRadius: 7,
    projectileRangePx: 780,
    projectileColor: 0xc084fc,
    trailColor: 0xa855f7,
    muzzleColor: 0xe879f9,
    spreadRad: 0.005,
    automatic: false,
  },
};

export const WEAPON_SLOT_MAP: Record<1 | 2 | 3, WeaponId> = {
  1: 'pistol',
  2: 'assault_rifle',
  3: 'energy_weapon',
};
