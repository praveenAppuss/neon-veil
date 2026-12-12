import { DEFAULT_MISSION_ID, type ObjectiveType } from '@neon-veil/shared';
import type { EnemyArchetypeId } from './enemies';

export interface MissionObjectiveConfig {
  id: string;
  type: ObjectiveType;
  label: string;
  target: number;
}

export interface MissionLocationZone {
  id: string;
  objectiveId: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface MissionCollectibleSpec {
  id: string;
  objectiveId: string;
  label: string;
  x: number;
  y: number;
}

export interface MissionActivationPointSpec {
  id: string;
  objectiveId: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface WaveEnemyEntry {
  archetype: EnemyArchetypeId;
  x: number;
  y: number;
  waypoints: Array<{ x: number; y: number }>;
}

export interface MissionWaveConfig {
  waveNumber: number;
  label: string;
  intermissionMs: number;
  waveXpBonus: number;
  enemies: WaveEnemyEntry[];
}

export interface MissionConfig {
  id: string;
  title: string;
  description: string;
  nextMissionId: string | null;
  baseMissionXp: number;
  xpPerElimination: number;
  objectives: MissionObjectiveConfig[];
  reachZones: MissionLocationZone[];
  collectibles: MissionCollectibleSpec[];
  activationPoints: MissionActivationPointSpec[];
  waves: MissionWaveConfig[];
}

export const MISSION_CATALOG: Record<string, MissionConfig> = {
  'mission-01-signal-breach': {
    id: 'mission-01-signal-breach',
    title: 'MISSION 01: SIGNAL BREACH',
    description:
      'Advance into Sector 01, recover Signal Cores, activate the Veil Relay Terminals, and survive Syndicate response waves.',
    nextMissionId: 'mission-02-veil-lockdown',
    baseMissionXp: 250,
    xpPerElimination: 25,
    objectives: [
      {
        id: 'obj-reach-plaza',
        type: 'reach_location',
        label: 'Reach West Checkpoint Plaza',
        target: 1,
      },
      {
        id: 'obj-collect-cores',
        type: 'collect_items',
        label: 'Recover Encrypted Signal Cores',
        target: 3,
      },
      {
        id: 'obj-activate-relays',
        type: 'activate_points',
        label: 'Activate Veil Relay Terminals',
        target: 2,
      },
      {
        id: 'obj-eliminate-units',
        type: 'eliminate',
        label: 'Eliminate Syndicate Units',
        target: 6,
      },
      {
        id: 'obj-survive-waves',
        type: 'survive_waves',
        label: 'Survive Security Response Waves',
        target: 3,
      },
    ],
    reachZones: [
      {
        id: 'zone-west-checkpoint',
        objectiveId: 'obj-reach-plaza',
        label: 'CHECKPOINT PLAZA',
        x: 720,
        y: 800,
        radius: 95,
      },
    ],
    collectibles: [
      {
        id: 'core-nw-alley',
        objectiveId: 'obj-collect-cores',
        label: 'SIGNAL CORE ALPHA',
        x: 525,
        y: 350,
      },
      {
        id: 'core-mid-boulevard',
        objectiveId: 'obj-collect-cores',
        label: 'SIGNAL CORE BETA',
        x: 1380,
        y: 610,
      },
      {
        id: 'core-south-alley',
        objectiveId: 'obj-collect-cores',
        label: 'SIGNAL CORE GAMMA',
        x: 1040,
        y: 1140,
      },
    ],
    activationPoints: [
      {
        id: 'terminal-nw-alley',
        objectiveId: 'obj-activate-relays',
        label: 'NORTH RELAY TERMINAL',
        x: 525,
        y: 155,
        radius: 56,
      },
      {
        id: 'terminal-courtyard-node',
        objectiveId: 'obj-activate-relays',
        label: 'RELAY NODE 01',
        x: 1910,
        y: 390,
        radius: 62,
      },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Recon Sweep',
        intermissionMs: 3200,
        waveXpBonus: 50,
        enemies: [
          {
            archetype: 'security_drone',
            x: 680,
            y: 780,
            waypoints: [
              { x: 680, y: 780 },
              { x: 960, y: 760 },
            ],
          },
          {
            archetype: 'security_drone',
            x: 525,
            y: 440,
            waypoints: [
              { x: 525, y: 440 },
              { x: 525, y: 210 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1120,
            y: 810,
            waypoints: [
              { x: 1040, y: 810 },
              { x: 1380, y: 825 },
            ],
          },
        ],
      },
      {
        waveNumber: 2,
        label: 'Syndicate Enforcers',
        intermissionMs: 3500,
        waveXpBonus: 75,
        enemies: [
          {
            archetype: 'security_drone',
            x: 1020,
            y: 610,
            waypoints: [
              { x: 860, y: 610 },
              { x: 1240, y: 610 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1460,
            y: 820,
            waypoints: [
              { x: 1380, y: 820 },
              { x: 1680, y: 820 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1040,
            y: 1180,
            waypoints: [
              { x: 1040, y: 1140 },
              { x: 1040, y: 1380 },
            ],
          },
        ],
      },
      {
        waveNumber: 3,
        label: 'Veil Containment Squad',
        intermissionMs: 0,
        waveXpBonus: 125,
        enemies: [
          {
            archetype: 'cyber_soldier',
            x: 1760,
            y: 780,
            waypoints: [
              { x: 1680, y: 780 },
              { x: 1960, y: 780 },
            ],
          },
          {
            archetype: 'heavy_unit',
            x: 1990,
            y: 760,
            waypoints: [
              { x: 1960, y: 740 },
              { x: 2120, y: 840 },
            ],
          },
          {
            archetype: 'heavy_unit',
            x: 1760,
            y: 360,
            waypoints: [
              { x: 1760, y: 360 },
              { x: 2050, y: 360 },
            ],
          },
        ],
      },
    ],
  },
  'mission-02-veil-lockdown': {
    id: 'mission-02-veil-lockdown',
    title: 'MISSION 02: VEIL LOCKDOWN',
    description:
      'Purge the Heavy Security Lockdown inside the Substation Courtyard and secure fresh Signal Cores.',
    nextMissionId: null,
    baseMissionXp: 400,
    xpPerElimination: 30,
    objectives: [
      {
        id: 'obj-m2-reach',
        type: 'reach_location',
        label: 'Breach Substation Courtyard',
        target: 1,
      },
      {
        id: 'obj-m2-cores',
        type: 'collect_items',
        label: 'Extract High-Yield Signal Cores',
        target: 2,
      },
      {
        id: 'obj-m2-activate',
        type: 'activate_points',
        label: 'Overload Courtyard Relay Node',
        target: 1,
      },
      {
        id: 'obj-m2-eliminate',
        type: 'eliminate',
        label: 'Eliminate Lockdown Forces',
        target: 8,
      },
      {
        id: 'obj-m2-waves',
        type: 'survive_waves',
        label: 'Survive Lockdown Escalation',
        target: 3,
      },
    ],
    reachZones: [
      {
        id: 'zone-m2-courtyard',
        objectiveId: 'obj-m2-reach',
        label: 'COURTYARD ENTRY',
        x: 1860,
        y: 590,
        radius: 88,
      },
    ],
    collectibles: [
      {
        id: 'm2-core-east',
        objectiveId: 'obj-m2-cores',
        label: 'LOCKDOWN CORE 01',
        x: 1750,
        y: 190,
      },
      {
        id: 'm2-core-south',
        objectiveId: 'obj-m2-cores',
        label: 'LOCKDOWN CORE 02',
        x: 1040,
        y: 1410,
      },
    ],
    activationPoints: [
      {
        id: 'm2-terminal-courtyard',
        objectiveId: 'obj-m2-activate',
        label: 'COURTYARD OVERLOAD NODE',
        x: 1910,
        y: 390,
        radius: 62,
      },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Lockdown Vanguards',
        intermissionMs: 3200,
        waveXpBonus: 75,
        enemies: [
          {
            archetype: 'cyber_soldier',
            x: 820,
            y: 780,
            waypoints: [
              { x: 760, y: 780 },
              { x: 1050, y: 780 },
            ],
          },
          {
            archetype: 'security_drone',
            x: 1380,
            y: 620,
            waypoints: [
              { x: 1180, y: 620 },
              { x: 1580, y: 620 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1540,
            y: 840,
            waypoints: [
              { x: 1440, y: 840 },
              { x: 1740, y: 840 },
            ],
          },
        ],
      },
      {
        waveNumber: 2,
        label: 'Armored Suppression',
        intermissionMs: 3500,
        waveXpBonus: 100,
        enemies: [
          {
            archetype: 'heavy_unit',
            x: 1760,
            y: 360,
            waypoints: [
              { x: 1760, y: 360 },
              { x: 2050, y: 360 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1980,
            y: 780,
            waypoints: [
              { x: 1860, y: 780 },
              { x: 2120, y: 780 },
            ],
          },
          {
            archetype: 'security_drone',
            x: 1040,
            y: 1200,
            waypoints: [
              { x: 1040, y: 1140 },
              { x: 1040, y: 1400 },
            ],
          },
        ],
      },
      {
        waveNumber: 3,
        label: 'Apex Citadel Guard',
        intermissionMs: 0,
        waveXpBonus: 150,
        enemies: [
          {
            archetype: 'heavy_unit',
            x: 1990,
            y: 740,
            waypoints: [
              { x: 1890, y: 740 },
              { x: 2130, y: 840 },
            ],
          },
          {
            archetype: 'heavy_unit',
            x: 1760,
            y: 190,
            waypoints: [
              { x: 1760, y: 190 },
              { x: 2040, y: 190 },
            ],
          },
          {
            archetype: 'cyber_soldier',
            x: 1400,
            y: 800,
            waypoints: [
              { x: 1360, y: 800 },
              { x: 1640, y: 800 },
            ],
          },
        ],
      },
    ],
  },
};

export function getMissionConfig(missionId?: string): MissionConfig {
  if (missionId && MISSION_CATALOG[missionId]) {
    return MISSION_CATALOG[missionId];
  }
  return MISSION_CATALOG[DEFAULT_MISSION_ID];
}
