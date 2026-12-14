import {
  DEFAULT_MISSION_ID,
  type BossId,
  type EnvironmentId,
  type ObjectiveType,
} from '@neon-veil/shared';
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

export interface MissionBossEncounter {
  bossId: BossId;
  spawnX: number;
  spawnY: number;
}

export interface MissionConfig {
  id: string;
  environmentId: EnvironmentId;
  isOptional?: boolean;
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
  bossEncounter?: MissionBossEncounter;
}

export const MISSION_CATALOG: Record<string, MissionConfig> = {
  'mission-01-signal-breach': {
    id: 'mission-01-signal-breach',
    environmentId: 'neon_city',
    isOptional: false,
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
    environmentId: 'neon_city',
    isOptional: false,
    title: 'MISSION 02: VEIL LOCKDOWN',
    description:
      'Purge the Heavy Security Lockdown inside the Substation Courtyard and secure fresh Signal Cores.',
    nextMissionId: 'mission-03-sublevel-tap',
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
  'mission-03-sublevel-tap': {
    id: 'mission-03-sublevel-tap',
    environmentId: 'underground_sector',
    isOptional: false,
    title: 'MISSION 03: SUB-LEVEL SIGNAL TAP',
    description:
      'Infiltrate Sub-Level 04, bypass bulkhead gates, recover Fiber Shards, and splice the Reactor Sump trunk.',
    nextMissionId: 'mission-05-foundry-override',
    baseMissionXp: 420,
    xpPerElimination: 36,
    objectives: [
      { id: 'obj-m3-reach', type: 'reach_location', label: 'Enter Reactor Sump Chamber', target: 1 },
      { id: 'obj-m3-cores', type: 'collect_items', label: 'Collect Fiber Relay Shards', target: 2 },
      { id: 'obj-m3-activate', type: 'activate_points', label: 'Splice Sub-Level Fiber Trunk', target: 1 },
      { id: 'obj-m3-eliminate', type: 'eliminate', label: 'Eliminate Tunnel Sentries', target: 6 },
      { id: 'obj-m3-waves', type: 'survive_waves', label: 'Hold Conduit Against Waves', target: 2 },
    ],
    reachZones: [
      { id: 'zone-m3-sump', objectiveId: 'obj-m3-reach', label: 'REACTOR SUMP', x: 1710, y: 460, radius: 90 },
    ],
    collectibles: [
      { id: 'm3-shard-pump', objectiveId: 'obj-m3-cores', label: 'FIBER SHARD 01', x: 600, y: 210 },
      { id: 'm3-shard-junction', objectiveId: 'obj-m3-cores', label: 'FIBER SHARD 02', x: 1120, y: 1290 },
    ],
    activationPoints: [
      { id: 'm3-node-trunk', objectiveId: 'obj-m3-activate', label: 'FIBER TRUNK NODE', x: 1770, y: 330, radius: 66 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Conduit Patrol',
        intermissionMs: 3200,
        waveXpBonus: 90,
        enemies: [
          { archetype: 'security_drone', x: 740, y: 720, waypoints: [{ x: 640, y: 720 }, { x: 1020, y: 720 }] },
          { archetype: 'cyber_soldier', x: 1140, y: 760, waypoints: [{ x: 1080, y: 760 }, { x: 1420, y: 760 }] },
          { archetype: 'security_drone', x: 600, y: 340, waypoints: [{ x: 540, y: 340 }, { x: 680, y: 220 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Bulkhead Breach Team',
        intermissionMs: 0,
        waveXpBonus: 130,
        enemies: [
          { archetype: 'heavy_unit', x: 1620, y: 320, waypoints: [{ x: 1580, y: 320 }, { x: 1920, y: 320 }] },
          { archetype: 'cyber_soldier', x: 1540, y: 740, waypoints: [{ x: 1420, y: 740 }, { x: 1840, y: 740 }] },
          { archetype: 'cyber_soldier', x: 1120, y: 1120, waypoints: [{ x: 1040, y: 1120 }, { x: 1220, y: 1300 }] },
        ],
      },
    ],
  },
  'mission-04-coolant-purge': {
    id: 'mission-04-coolant-purge',
    environmentId: 'underground_sector',
    isOptional: true,
    title: 'SIDE OP: COOLANT PURGE',
    description:
      'Optional sweep in Sub-Level 04: shut down overflowing coolant valves and clear tunnel patrols.',
    nextMissionId: 'mission-03-sublevel-tap',
    baseMissionXp: 340,
    xpPerElimination: 35,
    objectives: [
      { id: 'obj-m4-activate', type: 'activate_points', label: 'Seal Cryo-Coolant Valves', target: 2 },
      { id: 'obj-m4-eliminate', type: 'eliminate', label: 'Clear Conduit Threats', target: 5 },
      { id: 'obj-m4-waves', type: 'survive_waves', label: 'Survive Tunnel Sweep', target: 2 },
    ],
    reachZones: [],
    collectibles: [],
    activationPoints: [
      { id: 'm4-valve-west', objectiveId: 'obj-m4-activate', label: 'COOLANT VALVE A', x: 600, y: 220, radius: 60 },
      { id: 'm4-valve-south', objectiveId: 'obj-m4-activate', label: 'COOLANT VALVE B', x: 1120, y: 1280, radius: 60 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Cryo Drones',
        intermissionMs: 3000,
        waveXpBonus: 80,
        enemies: [
          { archetype: 'security_drone', x: 780, y: 710, waypoints: [{ x: 660, y: 710 }, { x: 1080, y: 710 }] },
          { archetype: 'cyber_soldier', x: 1120, y: 1080, waypoints: [{ x: 1060, y: 1080 }, { x: 1180, y: 1260 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Valve Response Team',
        intermissionMs: 0,
        waveXpBonus: 110,
        enemies: [
          { archetype: 'heavy_unit', x: 1360, y: 730, waypoints: [{ x: 1260, y: 730 }, { x: 1640, y: 730 }] },
          { archetype: 'cyber_soldier', x: 600, y: 340, waypoints: [{ x: 540, y: 340 }, { x: 640, y: 210 }] },
          { archetype: 'security_drone', x: 1680, y: 310, waypoints: [{ x: 1620, y: 310 }, { x: 1920, y: 310 }] },
        ],
      },
    ],
  },
  'mission-05-foundry-override': {
    id: 'mission-05-foundry-override',
    environmentId: 'industrial_zone',
    isOptional: false,
    title: 'MISSION 04: FOUNDRY CORE OVERRIDE',
    description:
      'Cross Sector 07 slag pits, override Foundry Core terminals, and shatter armored Syndicate forces.',
    nextMissionId: 'mission-07-lab-extraction',
    baseMissionXp: 520,
    xpPerElimination: 42,
    objectives: [
      { id: 'obj-m5-reach', type: 'reach_location', label: 'Breach Foundry Control Hall', target: 1 },
      { id: 'obj-m5-cores', type: 'collect_items', label: 'Recover Thermal Keycards', target: 2 },
      { id: 'obj-m5-activate', type: 'activate_points', label: 'Override Furnace Control Nexus', target: 1 },
      { id: 'obj-m5-eliminate', type: 'eliminate', label: 'Eliminate Foundry Garrison', target: 7 },
      { id: 'obj-m5-waves', type: 'survive_waves', label: 'Survive Smelter Assault', target: 2 },
    ],
    reachZones: [
      { id: 'zone-m5-hall', objectiveId: 'obj-m5-reach', label: 'FOUNDRY CONTROL', x: 1850, y: 450, radius: 92 },
    ],
    collectibles: [
      { id: 'm5-key-nw', objectiveId: 'obj-m5-cores', label: 'THERMAL KEY A', x: 680, y: 240 },
      { id: 'm5-key-sw', objectiveId: 'obj-m5-cores', label: 'THERMAL KEY B', x: 1210, y: 1320 },
    ],
    activationPoints: [
      { id: 'm5-nexus', objectiveId: 'obj-m5-activate', label: 'FURNACE NEXUS', x: 1930, y: 310, radius: 68 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Foundry Sentinels',
        intermissionMs: 3200,
        waveXpBonus: 110,
        enemies: [
          { archetype: 'cyber_soldier', x: 820, y: 780, waypoints: [{ x: 740, y: 780 }, { x: 1120, y: 780 }] },
          { archetype: 'security_drone', x: 680, y: 340, waypoints: [{ x: 600, y: 340 }, { x: 760, y: 220 }] },
          { archetype: 'cyber_soldier', x: 1460, y: 780, waypoints: [{ x: 1380, y: 780 }, { x: 1700, y: 780 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Armored Smelter Squad',
        intermissionMs: 0,
        waveXpBonus: 160,
        enemies: [
          { archetype: 'heavy_guard', x: 1920, y: 370, waypoints: [{ x: 1780, y: 370 }, { x: 2100, y: 370 }] },
          { archetype: 'heavy_unit', x: 1640, y: 750, waypoints: [{ x: 1500, y: 750 }, { x: 1920, y: 750 }] },
          { archetype: 'assassin', x: 1200, y: 1220, waypoints: [{ x: 1100, y: 1220 }, { x: 1300, y: 1360 }] },
          { archetype: 'ranged_hunter', x: 980, y: 690, waypoints: [{ x: 920, y: 690 }, { x: 1280, y: 690 }] },
        ],
      },
    ],
  },
  'mission-06-scrap-recovery': {
    id: 'mission-06-scrap-recovery',
    environmentId: 'industrial_zone',
    isOptional: true,
    title: 'SIDE OP: CAPACITOR SWEEP',
    description:
      'Optional Foundry salvage sweep: gather 3 capacitor caches across Sector 07.',
    nextMissionId: 'mission-05-foundry-override',
    baseMissionXp: 440,
    xpPerElimination: 40,
    objectives: [
      { id: 'obj-m6-cores', type: 'collect_items', label: 'Salvage Flux Capacitors', target: 3 },
      { id: 'obj-m6-eliminate', type: 'eliminate', label: 'Neutralize Salvage Raiders', target: 6 },
      { id: 'obj-m6-waves', type: 'survive_waves', label: 'Repel Patrol Waves', target: 2 },
    ],
    reachZones: [],
    collectibles: [
      { id: 'm6-cap-1', objectiveId: 'obj-m6-cores', label: 'CAPACITOR 01', x: 680, y: 260 },
      { id: 'm6-cap-2', objectiveId: 'obj-m6-cores', label: 'CAPACITOR 02', x: 1220, y: 1260 },
      { id: 'm6-cap-3', objectiveId: 'obj-m6-cores', label: 'CAPACITOR 03', x: 1960, y: 280 },
    ],
    activationPoints: [],
    waves: [
      {
        waveNumber: 1,
        label: 'Salvage Scouts',
        intermissionMs: 3200,
        waveXpBonus: 100,
        enemies: [
          { archetype: 'security_drone', x: 760, y: 780, waypoints: [{ x: 680, y: 780 }, { x: 1060, y: 780 }] },
          { archetype: 'cyber_soldier', x: 1260, y: 800, waypoints: [{ x: 1180, y: 800 }, { x: 1520, y: 800 }] },
          { archetype: 'cyber_soldier', x: 680, y: 320, waypoints: [{ x: 600, y: 320 }, { x: 740, y: 220 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Foundry Enforcers',
        intermissionMs: 0,
        waveXpBonus: 140,
        enemies: [
          { archetype: 'heavy_unit', x: 1860, y: 740, waypoints: [{ x: 1700, y: 740 }, { x: 2100, y: 740 }] },
          { archetype: 'cyber_soldier', x: 1920, y: 360, waypoints: [{ x: 1780, y: 360 }, { x: 2080, y: 360 }] },
          { archetype: 'security_drone', x: 1200, y: 1180, waypoints: [{ x: 1120, y: 1180 }, { x: 1280, y: 1360 }] },
        ],
      },
    ],
  },
  'mission-07-lab-extraction': {
    id: 'mission-07-lab-extraction',
    environmentId: 'cyber_research',
    isOptional: false,
    title: 'MISSION 05: VAULT EXTRACTION',
    description:
      'Infiltrate Aegis Bio-Neural Lab, extract Sovereign Decryption Shards, and breach the Neural Core.',
    nextMissionId: 'mission-09-last-signal',
    baseMissionXp: 640,
    xpPerElimination: 48,
    objectives: [
      { id: 'obj-m7-reach', type: 'reach_location', label: 'Enter Sovereign Data Vault', target: 1 },
      { id: 'obj-m7-cores', type: 'collect_items', label: 'Extract Sovereign Shards', target: 2 },
      { id: 'obj-m7-activate', type: 'activate_points', label: 'Unlock Neural Core Vault', target: 1 },
      { id: 'obj-m7-eliminate', type: 'eliminate', label: 'Eliminate Lab Sentinels', target: 8 },
      { id: 'obj-m7-waves', type: 'survive_waves', label: 'Survive Containment Lockdown', target: 2 },
    ],
    reachZones: [
      { id: 'zone-m7-vault', objectiveId: 'obj-m7-reach', label: 'DATA VAULT', x: 1720, y: 430, radius: 90 },
    ],
    collectibles: [
      { id: 'm7-shard-nw', objectiveId: 'obj-m7-cores', label: 'DECRYPT SHARD A', x: 610, y: 210 },
      { id: 'm7-shard-s', objectiveId: 'obj-m7-cores', label: 'DECRYPT SHARD B', x: 1110, y: 1260 },
    ],
    activationPoints: [
      { id: 'm7-core', objectiveId: 'obj-m7-activate', label: 'NEURAL CORE TERMINAL', x: 1780, y: 315, radius: 66 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Aegis Security Sweep',
        intermissionMs: 3200,
        waveXpBonus: 140,
        enemies: [
          { archetype: 'cyber_soldier', x: 760, y: 740, waypoints: [{ x: 660, y: 740 }, { x: 1080, y: 740 }] },
          { archetype: 'ranged_hunter', x: 1320, y: 720, waypoints: [{ x: 1200, y: 720 }, { x: 1620, y: 720 }] },
          { archetype: 'assassin', x: 600, y: 320, waypoints: [{ x: 540, y: 320 }, { x: 660, y: 200 }] },
          { archetype: 'heavy_guard', x: 1100, y: 1120, waypoints: [{ x: 1020, y: 1120 }, { x: 1180, y: 1300 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Vault Wardens',
        intermissionMs: 0,
        waveXpBonus: 200,
        enemies: [
          { archetype: 'elite_commander', x: 1720, y: 220, waypoints: [{ x: 1580, y: 220 }, { x: 1960, y: 220 }] },
          { archetype: 'heavy_guard', x: 1680, y: 740, waypoints: [{ x: 1520, y: 740 }, { x: 1960, y: 740 }] },
          { archetype: 'assassin', x: 1460, y: 690, waypoints: [{ x: 1360, y: 690 }, { x: 1740, y: 690 }] },
          { archetype: 'ranged_hunter', x: 960, y: 700, waypoints: [{ x: 860, y: 700 }, { x: 1240, y: 700 }] },
        ],
      },
    ],
  },
  'mission-08-sentinel-audit': {
    id: 'mission-08-sentinel-audit',
    environmentId: 'cyber_research',
    isOptional: true,
    title: 'SIDE OP: NEURAL MATRIX AUDIT',
    description:
      'Optional Research Facility audit: purge twin telemetry terminals across Aegis wings.',
    nextMissionId: 'mission-07-lab-extraction',
    baseMissionXp: 560,
    xpPerElimination: 46,
    objectives: [
      { id: 'obj-m8-activate', type: 'activate_points', label: 'Purge Telemetry Consoles', target: 2 },
      { id: 'obj-m8-eliminate', type: 'eliminate', label: 'Eliminate Facility Guards', target: 6 },
      { id: 'obj-m8-waves', type: 'survive_waves', label: 'Survive Counter-Intrusion', target: 2 },
    ],
    reachZones: [],
    collectibles: [],
    activationPoints: [
      { id: 'm8-console-nw', objectiveId: 'obj-m8-activate', label: 'STASIS TELEMETRY', x: 610, y: 220, radius: 60 },
      { id: 'm8-console-vault', objectiveId: 'obj-m8-activate', label: 'VAULT MATRIX', x: 1780, y: 315, radius: 66 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Lab Sentries',
        intermissionMs: 3000,
        waveXpBonus: 120,
        enemies: [
          { archetype: 'cyber_soldier', x: 780, y: 730, waypoints: [{ x: 680, y: 730 }, { x: 1120, y: 730 }] },
          { archetype: 'security_drone', x: 600, y: 310, waypoints: [{ x: 540, y: 310 }, { x: 680, y: 210 }] },
          { archetype: 'cyber_soldier', x: 1380, y: 710, waypoints: [{ x: 1280, y: 710 }, { x: 1640, y: 710 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Aegis Strike Squad',
        intermissionMs: 0,
        waveXpBonus: 160,
        enemies: [
          { archetype: 'heavy_unit', x: 1760, y: 350, waypoints: [{ x: 1600, y: 350 }, { x: 1960, y: 350 }] },
          { archetype: 'cyber_soldier', x: 1680, y: 740, waypoints: [{ x: 1500, y: 740 }, { x: 1920, y: 740 }] },
          { archetype: 'security_drone', x: 1110, y: 1180, waypoints: [{ x: 1020, y: 1180 }, { x: 1200, y: 1320 }] },
        ],
      },
    ],
  },
  'mission-09-last-signal': {
    id: 'mission-09-last-signal',
    environmentId: 'rooftop_district',
    isOptional: false,
    title: 'MISSION 06: THE LAST SIGNAL',
    description:
      'Storm Zenith Spire skybridges, power the Last Signal Broadcast Array, and break Aegis supremacy.',
    nextMissionId: null,
    baseMissionXp: 850,
    xpPerElimination: 58,
    objectives: [
      { id: 'obj-m9-reach', type: 'reach_location', label: 'Ascend Broadcast Spire Pad', target: 1 },
      { id: 'obj-m9-cores', type: 'collect_items', label: 'Charge Transmitter Cells', target: 2 },
      { id: 'obj-m9-activate', type: 'activate_points', label: 'Transmit The Last Signal', target: 1 },
      { id: 'obj-m9-eliminate', type: 'eliminate', label: 'Defeat Zenith Apex Guard', target: 9 },
      { id: 'obj-m9-waves', type: 'survive_waves', label: 'Hold Spire Until Uplink', target: 3 },
    ],
    reachZones: [
      { id: 'zone-m9-spire', objectiveId: 'obj-m9-reach', label: 'BROADCAST PAD', x: 1850, y: 450, radius: 96 },
    ],
    collectibles: [
      { id: 'm9-cell-1', objectiveId: 'obj-m9-cores', label: 'UPLINK CELL A', x: 610, y: 240 },
      { id: 'm9-cell-2', objectiveId: 'obj-m9-cores', label: 'UPLINK CELL B', x: 1170, y: 1260 },
    ],
    activationPoints: [
      { id: 'm9-array', objectiveId: 'obj-m9-activate', label: 'LAST SIGNAL ARRAY', x: 1900, y: 330, radius: 72 },
    ],
    waves: [
      {
        waveNumber: 1,
        label: 'Skybridge Vanguards',
        intermissionMs: 3200,
        waveXpBonus: 150,
        enemies: [
          { archetype: 'cyber_soldier', x: 780, y: 760, waypoints: [{ x: 700, y: 760 }, { x: 1100, y: 760 }] },
          { archetype: 'security_drone', x: 610, y: 340, waypoints: [{ x: 540, y: 340 }, { x: 690, y: 220 }] },
          { archetype: 'cyber_soldier', x: 1380, y: 830, waypoints: [{ x: 1260, y: 830 }, { x: 1680, y: 830 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Zenith Armored Drop',
        intermissionMs: 3400,
        waveXpBonus: 200,
        enemies: [
          { archetype: 'heavy_unit', x: 1720, y: 740, waypoints: [{ x: 1540, y: 740 }, { x: 2020, y: 740 }] },
          { archetype: 'cyber_soldier', x: 1170, y: 1140, waypoints: [{ x: 1080, y: 1140 }, { x: 1260, y: 1320 }] },
          { archetype: 'security_drone', x: 1860, y: 340, waypoints: [{ x: 1720, y: 340 }, { x: 2080, y: 340 }] },
        ],
      },
      {
        waveNumber: 3,
        label: 'Aegis Citadel Command',
        intermissionMs: 0,
        waveXpBonus: 300,
        enemies: [
          { archetype: 'heavy_unit', x: 1760, y: 220, waypoints: [{ x: 1620, y: 220 }, { x: 2060, y: 220 }] },
          { archetype: 'heavy_unit', x: 1960, y: 740, waypoints: [{ x: 1760, y: 740 }, { x: 2140, y: 740 }] },
          { archetype: 'cyber_soldier', x: 1480, y: 720, waypoints: [{ x: 1380, y: 720 }, { x: 1740, y: 720 }] },
        ],
      },
    ],
  },
  'mission-10-skybridge-defense': {
    id: 'mission-10-skybridge-defense',
    environmentId: 'rooftop_district',
    isOptional: true,
    title: 'SIDE OP: SKYBRIDGE OVERLOAD',
    description:
      'Optional Apex defense trial: hold Zenith Spire skybridges against escalating Aegis strike teams.',
    nextMissionId: null,
    baseMissionXp: 760,
    xpPerElimination: 55,
    objectives: [
      { id: 'obj-m10-eliminate', type: 'eliminate', label: 'Neutralize Apex Strike Teams', target: 8 },
      { id: 'obj-m10-waves', type: 'survive_waves', label: 'Survive Skybridge Assault', target: 3 },
    ],
    reachZones: [],
    collectibles: [],
    activationPoints: [],
    waves: [
      {
        waveNumber: 1,
        label: 'Orbital Drones',
        intermissionMs: 2800,
        waveXpBonus: 130,
        enemies: [
          { archetype: 'security_drone', x: 760, y: 760, waypoints: [{ x: 660, y: 760 }, { x: 1080, y: 760 }] },
          { archetype: 'cyber_soldier', x: 1220, y: 760, waypoints: [{ x: 1120, y: 760 }, { x: 1520, y: 760 }] },
          { archetype: 'security_drone', x: 610, y: 320, waypoints: [{ x: 540, y: 320 }, { x: 690, y: 220 }] },
        ],
      },
      {
        waveNumber: 2,
        label: 'Skybridge Enforcers',
        intermissionMs: 3000,
        waveXpBonus: 180,
        enemies: [
          { archetype: 'heavy_unit', x: 1620, y: 750, waypoints: [{ x: 1460, y: 750 }, { x: 1940, y: 750 }] },
          { archetype: 'cyber_soldier', x: 1170, y: 1140, waypoints: [{ x: 1080, y: 1140 }, { x: 1280, y: 1320 }] },
        ],
      },
      {
        waveNumber: 3,
        label: 'Apex Heavy Phalanx',
        intermissionMs: 0,
        waveXpBonus: 260,
        enemies: [
          { archetype: 'heavy_unit', x: 1880, y: 720, waypoints: [{ x: 1700, y: 720 }, { x: 2120, y: 720 }] },
          { archetype: 'heavy_unit', x: 1840, y: 310, waypoints: [{ x: 1680, y: 310 }, { x: 2060, y: 310 }] },
          { archetype: 'cyber_soldier', x: 1340, y: 720, waypoints: [{ x: 1240, y: 720 }, { x: 1640, y: 720 }] },
        ],
      },
    ],
  },
  'mission-11-warden-citadel': {
    id: 'mission-11-warden-citadel',
    environmentId: 'neon_city',
    isOptional: true,
    title: 'BOSS RAID: THE WARDEN',
    description:
      'Engage Aegis Armored Commander THE WARDEN on Neon City Boulevard, dodge telegraphed shockwaves, and shatter his core.',
    nextMissionId: 'mission-03-sublevel-tap',
    baseMissionXp: 680,
    xpPerElimination: 45,
    bossEncounter: {
      bossId: 'the_warden',
      spawnX: 1040,
      spawnY: 780,
    },
    objectives: [
      { id: 'obj-m11-boss', type: 'defeat_boss', label: 'Defeat THE WARDEN (MK-IX Commander)', target: 1 },
    ],
    reachZones: [],
    collectibles: [],
    activationPoints: [],
    waves: [
      {
        waveNumber: 1,
        label: 'Warden Vanguard Escort',
        intermissionMs: 0,
        waveXpBonus: 120,
        enemies: [
          { archetype: 'security_drone', x: 960, y: 690, waypoints: [{ x: 860, y: 690 }, { x: 1120, y: 690 }] },
          { archetype: 'assassin', x: 1120, y: 880, waypoints: [{ x: 980, y: 880 }, { x: 1260, y: 880 }] },
        ],
      },
    ],
  },
  'mission-12-phantom-zenith': {
    id: 'mission-12-phantom-zenith',
    environmentId: 'rooftop_district',
    isOptional: true,
    title: 'BOSS RAID: PHANTOM ZERO',
    description:
      'Confront experimental combat unit PHANTOM ZERO across the Zenith Spire Skybridge and exploit overheat windows.',
    nextMissionId: null,
    baseMissionXp: 1100,
    xpPerElimination: 65,
    bossEncounter: {
      bossId: 'phantom_zero',
      spawnX: 1060,
      spawnY: 780,
    },
    objectives: [
      { id: 'obj-m12-boss', type: 'defeat_boss', label: 'Defeat PHANTOM ZERO', target: 1 },
    ],
    reachZones: [],
    collectibles: [],
    activationPoints: [],
    waves: [
      {
        waveNumber: 1,
        label: 'Apex Interceptor Escort',
        intermissionMs: 0,
        waveXpBonus: 180,
        enemies: [
          { archetype: 'ranged_hunter', x: 1220, y: 710, waypoints: [{ x: 1120, y: 710 }, { x: 1320, y: 710 }] },
          { archetype: 'elite_commander', x: 1260, y: 860, waypoints: [{ x: 1160, y: 860 }, { x: 1420, y: 860 }] },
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
