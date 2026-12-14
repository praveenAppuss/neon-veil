import type { BossId } from './bosses';

export const ENVIRONMENT_IDS = [
  'neon_city',
  'underground_sector',
  'industrial_zone',
  'cyber_research',
  'rooftop_district',
] as const;

export type EnvironmentId = (typeof ENVIRONMENT_IDS)[number];

export type EnvironmentDifficultyLabel =
  | 'Standard'
  | 'Moderate'
  | 'Elevated'
  | 'High'
  | 'Apex';

export interface EnvironmentSpec {
  id: EnvironmentId;
  name: string;
  subtitle: string;
  sectorLabel: string;
  description: string;
  difficultyRating: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: EnvironmentDifficultyLabel;
  accentHex: string;
  secondaryHex: string;
  atmosphereMode: 'rain' | 'spores' | 'embers' | 'data_motes' | 'high_wind';
  unlockRequirementLabel: string;
  requiredMissionId?: string;
  requiredLevel?: number;
  mapCoords: { xPercent: number; yPercent: number };
}

export const ENVIRONMENT_CATALOG: Record<EnvironmentId, EnvironmentSpec> = {
  neon_city: {
    id: 'neon_city',
    name: 'NEON CITY',
    subtitle: 'The Forgotten Transit Ward',
    sectorLabel: 'SECTOR 01 // FLOODED BOULEVARD & RELAY COURTYARD',
    description:
      'Rain-lashed urban arterial lined with abandoned mag-lev carriers, flickering Syndicate holograms, and active defense drones.',
    difficultyRating: 1,
    difficultyLabel: 'Standard',
    accentHex: '#22d3ee',
    secondaryHex: '#a855f7',
    atmosphereMode: 'rain',
    unlockRequirementLabel: 'Available from Deployment Start',
    mapCoords: { xPercent: 18, yPercent: 64 },
  },
  underground_sector: {
    id: 'underground_sector',
    name: 'UNDERGROUND SECTOR',
    subtitle: 'Sub-Level Conduit 04',
    sectorLabel: 'SUB-LEVEL 04 // COOLANT MAINTENANCE TUNNELS',
    description:
      'Claustrophobic subterranean utility bunkers scarred by leaking cryo-coolant channels, bulkhead blast doors, and close-quarters patrols.',
    difficultyRating: 2,
    difficultyLabel: 'Moderate',
    accentHex: '#2dd4bf',
    secondaryHex: '#38bdf8',
    atmosphereMode: 'spores',
    unlockRequirementLabel: 'Complete Mission 01: Signal Breach or Reach Level 2',
    requiredMissionId: 'mission-01-signal-breach',
    requiredLevel: 2,
    mapCoords: { xPercent: 34, yPercent: 80 },
  },
  industrial_zone: {
    id: 'industrial_zone',
    name: 'ABANDONED INDUSTRIAL ZONE',
    subtitle: 'Sector 07 Foundry Works',
    sectorLabel: 'SECTOR 07 // DECOMMISSIONED SMELTER & CARGO YARD',
    description:
      'Ruined heavy manufacturing yard illuminated by superheated slag pits, gantry cranes, and armored Syndicate suppression squads.',
    difficultyRating: 3,
    difficultyLabel: 'Elevated',
    accentHex: '#f59e0b',
    secondaryHex: '#f43f5e',
    atmosphereMode: 'embers',
    unlockRequirementLabel: 'Complete Mission 03: Sub-Level Signal Tap or Reach Level 3',
    requiredMissionId: 'mission-03-sublevel-tap',
    requiredLevel: 3,
    mapCoords: { xPercent: 56, yPercent: 54 },
  },
  cyber_research: {
    id: 'cyber_research',
    name: 'CYBER RESEARCH FACILITY',
    subtitle: 'Aegis Bio-Neural Lab',
    sectorLabel: 'SECTOR 11 // CLASSIFIED CONFINEMENT & DATA VAULT',
    description:
      'Sterile obsidian laboratories housing unstable plasma containment fields, automated vault bulkheads, and precision Syndicate sentinels.',
    difficultyRating: 4,
    difficultyLabel: 'High',
    accentHex: '#a855f7',
    secondaryHex: '#f472b6',
    atmosphereMode: 'data_motes',
    unlockRequirementLabel: 'Complete Mission 04: Foundry Core Override or Reach Level 4',
    requiredMissionId: 'mission-05-foundry-override',
    requiredLevel: 4,
    mapCoords: { xPercent: 72, yPercent: 34 },
  },
  rooftop_district: {
    id: 'rooftop_district',
    name: 'ROOFTOP DISTRICT',
    subtitle: 'Zenith Spire Skyline',
    sectorLabel: 'SECTOR 99 // ELEVATED SKYBRIDGE & BROADCAST ARRAY',
    description:
      'High-altitude corporate skybridges suspended above Aethelgard-9 where the Last Signal transmitter awaits liberation against elite guards.',
    difficultyRating: 5,
    difficultyLabel: 'Apex',
    accentHex: '#f43f5e',
    secondaryHex: '#22d3ee',
    atmosphereMode: 'high_wind',
    unlockRequirementLabel: 'Complete Mission 05: Vault Extraction & Reach Level 4 (or 5 Missions)',
    requiredMissionId: 'mission-07-lab-extraction',
    requiredLevel: 4,
    mapCoords: { xPercent: 86, yPercent: 18 },
  },
};

export interface WorldMissionMeta {
  id: string;
  orderNumber: number;
  title: string;
  environmentId: EnvironmentId;
  isOptional: boolean;
  difficultyRating: 1 | 2 | 3 | 4 | 5;
  difficultyLabel: EnvironmentDifficultyLabel;
  description: string;
  nextMissionId: string | null;
  baseMissionXp: number;
  xpPerElimination: number;
  unlockRequirementLabel: string;
  requiredMissionId?: string;
  requiredLevel?: number;
  bossId?: BossId;
}

export const WORLD_MISSION_METADATA: readonly WorldMissionMeta[] = [
  {
    id: 'mission-01-signal-breach',
    orderNumber: 1,
    title: 'MISSION 01: SIGNAL BREACH',
    environmentId: 'neon_city',
    isOptional: false,
    difficultyRating: 1,
    difficultyLabel: 'Standard',
    description:
      'Advance through Neon City boulevard, recover encrypted Signal Cores, activate Veil Relays, and neutralize Syndicate patrols.',
    nextMissionId: 'mission-02-veil-lockdown',
    baseMissionXp: 250,
    xpPerElimination: 25,
    unlockRequirementLabel: 'Starter Operation',
  },
  {
    id: 'mission-02-veil-lockdown',
    orderNumber: 2,
    title: 'MISSION 02: VEIL LOCKDOWN',
    environmentId: 'neon_city',
    isOptional: false,
    difficultyRating: 2,
    difficultyLabel: 'Moderate',
    description:
      'Infiltrate the Citadel Courtyard, decrypt firewall nodes, and survive escalating Heavy Security waves.',
    nextMissionId: 'mission-03-sublevel-tap',
    baseMissionXp: 360,
    xpPerElimination: 32,
    unlockRequirementLabel: 'Complete Mission 01: Signal Breach',
    requiredMissionId: 'mission-01-signal-breach',
  },
  {
    id: 'mission-03-sublevel-tap',
    orderNumber: 3,
    title: 'MISSION 03: SUB-LEVEL SIGNAL TAP',
    environmentId: 'underground_sector',
    isOptional: false,
    difficultyRating: 2,
    difficultyLabel: 'Moderate',
    description:
      'Bypass subterranean bulkhead doors, avoid leaking cryo-coolant trenches, and splice into the Underground fiber trunk.',
    nextMissionId: 'mission-05-foundry-override',
    baseMissionXp: 420,
    xpPerElimination: 36,
    unlockRequirementLabel: 'Unlock Underground Sector',
    requiredMissionId: 'mission-01-signal-breach',
    requiredLevel: 2,
  },
  {
    id: 'mission-04-coolant-purge',
    orderNumber: 4,
    title: 'SIDE OP: COOLANT PURGE',
    environmentId: 'underground_sector',
    isOptional: true,
    difficultyRating: 2,
    difficultyLabel: 'Moderate',
    description:
      'Optional tactical sweep in Sub-Level 04: purge overflowing cryo-valves and recover spare resistance capacitor packs.',
    nextMissionId: 'mission-03-sublevel-tap',
    baseMissionXp: 340,
    xpPerElimination: 35,
    unlockRequirementLabel: 'Unlock Underground Sector',
    requiredMissionId: 'mission-01-signal-breach',
    requiredLevel: 2,
  },
  {
    id: 'mission-05-foundry-override',
    orderNumber: 5,
    title: 'MISSION 04: FOUNDRY CORE OVERRIDE',
    environmentId: 'industrial_zone',
    isOptional: false,
    difficultyRating: 3,
    difficultyLabel: 'Elevated',
    description:
      'Cross Sector 07 slag pits, override dual smelter controls, and break the Foundry garrison.',
    nextMissionId: 'mission-07-lab-extraction',
    baseMissionXp: 520,
    xpPerElimination: 42,
    unlockRequirementLabel: 'Complete Mission 03 or Reach Level 3',
    requiredMissionId: 'mission-03-sublevel-tap',
    requiredLevel: 3,
  },
  {
    id: 'mission-06-scrap-recovery',
    orderNumber: 6,
    title: 'SIDE OP: CAPACITOR SWEEP',
    environmentId: 'industrial_zone',
    isOptional: true,
    difficultyRating: 3,
    difficultyLabel: 'Elevated',
    description:
      'Optional Foundry salvage run: collect high-grade capacitor cores under sustained drone pressure.',
    nextMissionId: 'mission-05-foundry-override',
    baseMissionXp: 440,
    xpPerElimination: 40,
    unlockRequirementLabel: 'Unlock Abandoned Industrial Zone',
    requiredMissionId: 'mission-03-sublevel-tap',
    requiredLevel: 3,
  },
  {
    id: 'mission-07-lab-extraction',
    orderNumber: 7,
    title: 'MISSION 05: VAULT EXTRACTION',
    environmentId: 'cyber_research',
    isOptional: false,
    difficultyRating: 4,
    difficultyLabel: 'High',
    description:
      'Breach Aegis Bio-Neural Lab containment doors, secure Sovereign decryption shards, and survive sentinel defense waves.',
    nextMissionId: 'mission-09-last-signal',
    baseMissionXp: 640,
    xpPerElimination: 48,
    unlockRequirementLabel: 'Complete Mission 04 or Reach Level 4',
    requiredMissionId: 'mission-05-foundry-override',
    requiredLevel: 4,
  },
  {
    id: 'mission-08-sentinel-audit',
    orderNumber: 8,
    title: 'SIDE OP: NEURAL MATRIX AUDIT',
    environmentId: 'cyber_research',
    isOptional: true,
    difficultyRating: 4,
    difficultyLabel: 'High',
    description:
      'Optional Research Facility sweep: shut down rogue neural telemetry nodes before Aegis reinforcements lock down Sector 11.',
    nextMissionId: 'mission-07-lab-extraction',
    baseMissionXp: 560,
    xpPerElimination: 46,
    unlockRequirementLabel: 'Unlock Cyber Research Facility',
    requiredMissionId: 'mission-05-foundry-override',
    requiredLevel: 4,
  },
  {
    id: 'mission-09-last-signal',
    orderNumber: 9,
    title: 'MISSION 06: THE LAST SIGNAL',
    environmentId: 'rooftop_district',
    isOptional: false,
    difficultyRating: 5,
    difficultyLabel: 'Apex',
    description:
      'Ascend Zenith Spire skybridges, power the final broadcast array, and defeat Aegis Apex forces to broadcast humanity’s signal.',
    nextMissionId: null,
    baseMissionXp: 850,
    xpPerElimination: 58,
    unlockRequirementLabel: 'Complete Mission 05 & Reach Level 4 (or 5 Missions)',
    requiredMissionId: 'mission-07-lab-extraction',
    requiredLevel: 4,
  },
  {
    id: 'mission-10-skybridge-defense',
    orderNumber: 10,
    title: 'SIDE OP: SKYBRIDGE OVERLOAD',
    environmentId: 'rooftop_district',
    isOptional: true,
    difficultyRating: 5,
    difficultyLabel: 'Apex',
    description:
      'Optional Apex defense trial on the Zenith Helipad against relentless heavy cybernetic strike teams.',
    nextMissionId: null,
    baseMissionXp: 760,
    xpPerElimination: 55,
    unlockRequirementLabel: 'Unlock Rooftop District',
    requiredMissionId: 'mission-07-lab-extraction',
    requiredLevel: 4,
  },
  {
    id: 'mission-11-warden-citadel',
    orderNumber: 11,
    title: 'BOSS RAID: THE WARDEN',
    environmentId: 'neon_city',
    isOptional: true,
    difficultyRating: 3,
    difficultyLabel: 'Elevated',
    description:
      'High-priority boss interception: confront Aegis Armored Commander THE WARDEN inside the Substation Courtyard.',
    nextMissionId: 'mission-03-sublevel-tap',
    baseMissionXp: 680,
    xpPerElimination: 45,
    unlockRequirementLabel: 'Complete Mission 01: Signal Breach',
    requiredMissionId: 'mission-01-signal-breach',
    bossId: 'the_warden',
  },
  {
    id: 'mission-12-phantom-zenith',
    orderNumber: 12,
    title: 'BOSS RAID: PHANTOM ZERO',
    environmentId: 'rooftop_district',
    isOptional: true,
    difficultyRating: 5,
    difficultyLabel: 'Apex',
    description:
      'Apex boss confrontation on Zenith Spire against experimental combat machine PHANTOM ZERO.',
    nextMissionId: null,
    baseMissionXp: 1100,
    xpPerElimination: 65,
    unlockRequirementLabel: 'Unlock Rooftop District',
    requiredMissionId: 'mission-07-lab-extraction',
    requiredLevel: 4,
    bossId: 'phantom_zero',
  },
];

export const WORLD_MISSION_ID_SET = new Set(WORLD_MISSION_METADATA.map((m) => m.id));

export const STARTER_ENVIRONMENT_IDS: readonly EnvironmentId[] = ['neon_city'];
export const STARTER_MISSION_IDS: readonly string[] = ['mission-01-signal-breach'];

export interface MissionCompletionRecord {
  completions: number;
  bestXp: number;
  bestEliminations: number;
  lastCompletedAt: string;
}

export function getEnvironmentSpec(environmentId: EnvironmentId): EnvironmentSpec {
  return ENVIRONMENT_CATALOG[environmentId] ?? ENVIRONMENT_CATALOG.neon_city;
}

export function getWorldMissionMeta(missionId: string): WorldMissionMeta {
  return (
    WORLD_MISSION_METADATA.find((m) => m.id === missionId) ?? WORLD_MISSION_METADATA[0]
  );
}

export function getMissionsForEnvironment(environmentId: EnvironmentId): WorldMissionMeta[] {
  return WORLD_MISSION_METADATA.filter((m) => m.environmentId === environmentId);
}

export function evaluateEnvironmentUnlocks(params: {
  unlockedEnvironmentIds: readonly EnvironmentId[];
  completedMissionIds: readonly string[];
  level: number;
}): EnvironmentId[] {
  const owned = new Set<EnvironmentId>(params.unlockedEnvironmentIds);
  const completed = new Set(params.completedMissionIds);
  const added: EnvironmentId[] = [];

  const rules: Record<EnvironmentId, boolean> = {
    neon_city: true,
    underground_sector: completed.has('mission-01-signal-breach') || params.level >= 2,
    industrial_zone: completed.has('mission-03-sublevel-tap') || params.level >= 3,
    cyber_research: completed.has('mission-05-foundry-override') || params.level >= 4,
    rooftop_district:
      (completed.has('mission-07-lab-extraction') && params.level >= 4) ||
      completed.size >= 5,
  };

  for (const envId of ENVIRONMENT_IDS) {
    if (!owned.has(envId) && rules[envId]) {
      owned.add(envId);
      added.push(envId);
    }
  }

  return added;
}

export function evaluateMissionUnlocks(params: {
  unlockedEnvironmentIds: readonly EnvironmentId[];
  unlockedMissionIds: readonly string[];
  completedMissionIds: readonly string[];
  level: number;
}): string[] {
  const envSet = new Set<EnvironmentId>(params.unlockedEnvironmentIds);
  const unlockedSet = new Set(params.unlockedMissionIds);
  const completed = new Set(params.completedMissionIds);
  const added: string[] = [];

  const missionRules: Record<string, boolean> = {
    'mission-01-signal-breach': true,
    'mission-02-veil-lockdown': completed.has('mission-01-signal-breach'),
    'mission-03-sublevel-tap': envSet.has('underground_sector'),
    'mission-04-coolant-purge': envSet.has('underground_sector'),
    'mission-05-foundry-override': envSet.has('industrial_zone'),
    'mission-06-scrap-recovery': envSet.has('industrial_zone'),
    'mission-07-lab-extraction': envSet.has('cyber_research'),
    'mission-08-sentinel-audit': envSet.has('cyber_research'),
    'mission-09-last-signal': envSet.has('rooftop_district'),
    'mission-10-skybridge-defense': envSet.has('rooftop_district'),
    'mission-11-warden-citadel': completed.has('mission-01-signal-breach') || params.level >= 2,
    'mission-12-phantom-zenith': envSet.has('rooftop_district'),
  };

  for (const mission of WORLD_MISSION_METADATA) {
    if (!unlockedSet.has(mission.id) && missionRules[mission.id]) {
      unlockedSet.add(mission.id);
      added.push(mission.id);
    }
  }

  return added;
}
