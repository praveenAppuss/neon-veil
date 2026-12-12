import type { EnvironmentId } from './environments';

export const BOSS_IDS = ['the_warden', 'phantom_zero'] as const;
export type BossId = (typeof BOSS_IDS)[number];

export type BossPhaseNumber = 1 | 2 | 3;

export interface BossPhaseMeta {
  phase: BossPhaseNumber;
  label: string;
  hpThresholdRatio: number;
  description: string;
}

export interface BossCatalogSpec {
  id: BossId;
  name: string;
  codename: string;
  environmentId: EnvironmentId;
  maxHp: number;
  moveSpeed: number;
  contactDamage: number;
  xpBonus: number;
  creditsBonus: number;
  accentHex: string;
  secondaryHex: string;
  accentColor: number;
  secondaryColor: number;
  phases: readonly [BossPhaseMeta, BossPhaseMeta, BossPhaseMeta];
}

export const BOSS_CATALOG: Record<BossId, BossCatalogSpec> = {
  the_warden: {
    id: 'the_warden',
    name: 'THE WARDEN',
    codename: 'AEGIS ARMORED COMMANDER // MK-IX',
    environmentId: 'neon_city',
    maxHp: 1450,
    moveSpeed: 92,
    contactDamage: 22,
    xpBonus: 320,
    creditsBonus: 180,
    accentHex: '#f43f5e',
    secondaryHex: '#a855f7',
    accentColor: 0xf43f5e,
    secondaryColor: 0xa855f7,
    phases: [
      {
        phase: 1,
        label: 'Aegis Suppression',
        hpThresholdRatio: 1,
        description: 'Heavy energy cannon volleys and telegraphed kinetic ground shockwaves.',
      },
      {
        phase: 2,
        label: 'Bulwark Shield Protocol',
        hpThresholdRatio: 0.65,
        description: 'Deploys rotating defensive shield barrier followed by vulnerable overheat windows.',
      },
      {
        phase: 3,
        label: 'Overdrive Bombardment',
        hpThresholdRatio: 0.35,
        description: 'Rapid area bombardment strikes, multi-arc volleys, and relentless pursuit.',
      },
    ],
  },
  phantom_zero: {
    id: 'phantom_zero',
    name: 'PHANTOM ZERO',
    codename: 'EXPERIMENTAL INTERCEPTOR UNIT // 00',
    environmentId: 'rooftop_district',
    maxHp: 1750,
    moveSpeed: 158,
    contactDamage: 24,
    xpBonus: 480,
    creditsBonus: 260,
    accentHex: '#a855f7',
    secondaryHex: '#22d3ee',
    accentColor: 0xa855f7,
    secondaryColor: 0x22d3ee,
    phases: [
      {
        phase: 1,
        label: 'Phantom Skirmish',
        hpThresholdRatio: 1,
        description: 'Telegraphed dash strikes paired with high-velocity twin plasma bolts.',
      },
      {
        phase: 2,
        label: 'Phase Shift Matrix',
        hpThresholdRatio: 0.65,
        description: 'Alternates temporary defensive phase cloak with spiral energy combinations.',
      },
      {
        phase: 3,
        label: 'Singularity Overclock',
        hpThresholdRatio: 0.35,
        description: 'Chained combo dashes, crossfire arcs, and radial plasma nova bursts.',
      },
    ],
  },
};

export function getBossSpec(bossId: BossId): BossCatalogSpec {
  return BOSS_CATALOG[bossId];
}

export function computeBossPhaseFromRatio(hpRatio: number): BossPhaseNumber {
  if (hpRatio <= 0.35) {
    return 3;
  }
  if (hpRatio <= 0.65) {
    return 2;
  }
  return 1;
}
