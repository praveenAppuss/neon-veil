import type { EnvironmentId } from '@neon-veil/shared';
import {
  FORGOTTEN_DISTRICT_MAP,
  type BuildingBlock,
  type ExplorationLandmark,
  type NeonSignSpec,
  type ObstacleProp,
  type RectArea,
  type StreetLightSpec,
  type WorldPoint,
} from './forgottenDistrictMap';

export interface HazardZoneSpec extends RectArea {
  label: string;
  damagePerTick: number;
  tickIntervalMs: number;
  color: number;
}

export interface SecurityDoorSpec extends RectArea {
  label: string;
  unlockRadius: number;
  accentColor: number;
}

export interface EnvironmentVisualTheme {
  floorColor: number;
  gridColor: number;
  roadColor: number;
  sidewalkColor: number;
  alleyColor: number;
  zoneBgColor: number;
  zoneBorderColor: number;
  hazeColor: number;
  hazeAlpha: number;
  particleColor: number;
  atmosphereMode: 'rain' | 'spores' | 'embers' | 'data_motes' | 'high_wind';
}

export interface EnvironmentMapConfig {
  id: EnvironmentId;
  name: string;
  sectorLabel: string;
  worldWidth: number;
  worldHeight: number;
  playerSpawn: WorldPoint;
  theme: EnvironmentVisualTheme;
  mainRoad: RectArea;
  sidewalks: RectArea[];
  alleys: RectArea[];
  explorationZone: RectArea;
  explorationLandmark: ExplorationLandmark;
  buildings: BuildingBlock[];
  obstacles: ObstacleProp[];
  streetLights: StreetLightSpec[];
  neonSigns: NeonSignSpec[];
  hazards: HazardZoneSpec[];
  securityDoors: SecurityDoorSpec[];
}

export const ENVIRONMENT_MAPS: Record<EnvironmentId, EnvironmentMapConfig> = {
  neon_city: {
    id: 'neon_city',
    name: 'THE FORGOTTEN DISTRICT',
    sectorLabel: 'SECTOR 01 // NEON CITY TRANSIT WARD',
    worldWidth: FORGOTTEN_DISTRICT_MAP.worldWidth,
    worldHeight: FORGOTTEN_DISTRICT_MAP.worldHeight,
    playerSpawn: { ...FORGOTTEN_DISTRICT_MAP.playerSpawn },
    theme: {
      floorColor: 0x070a12,
      gridColor: 0x111827,
      roadColor: 0x0b101d,
      sidewalkColor: 0x131b2e,
      alleyColor: 0x0c111e,
      zoneBgColor: 0x0d1222,
      zoneBorderColor: 0xa855f7,
      hazeColor: 0x050814,
      hazeAlpha: 0.14,
      particleColor: 0x67e8f9,
      atmosphereMode: 'rain',
    },
    mainRoad: { ...FORGOTTEN_DISTRICT_MAP.mainRoad },
    sidewalks: [...FORGOTTEN_DISTRICT_MAP.sidewalks],
    alleys: [...FORGOTTEN_DISTRICT_MAP.alleys],
    explorationZone: { ...FORGOTTEN_DISTRICT_MAP.explorationZone },
    explorationLandmark: { ...FORGOTTEN_DISTRICT_MAP.explorationLandmark },
    buildings: [...FORGOTTEN_DISTRICT_MAP.buildings],
    obstacles: [...FORGOTTEN_DISTRICT_MAP.obstacles],
    streetLights: [...FORGOTTEN_DISTRICT_MAP.streetLights],
    neonSigns: [...FORGOTTEN_DISTRICT_MAP.neonSigns],
    hazards: [
      {
        id: 'hazard-neon-arc-puddle',
        label: 'LIVE CONDUIT LEAK',
        x: 1360,
        y: 880,
        width: 110,
        height: 55,
        damagePerTick: 8,
        tickIntervalMs: 1100,
        color: 0x22d3ee,
      },
    ],
    securityDoors: [
      {
        id: 'door-courtyard-gate',
        label: 'COURTYARD SECURITY GATE',
        x: 1740,
        y: 500,
        width: 240,
        height: 28,
        unlockRadius: 150,
        accentColor: 0x22d3ee,
      },
    ],
  },

  underground_sector: {
    id: 'underground_sector',
    name: 'UNDERGROUND SECTOR',
    sectorLabel: 'SUB-LEVEL 04 // COOLANT MAINTENANCE TUNNELS',
    worldWidth: 2200,
    worldHeight: 1500,
    playerSpawn: { x: 210, y: 750 },
    theme: {
      floorColor: 0x050c0f,
      gridColor: 0x0f242c,
      roadColor: 0x09161b,
      sidewalkColor: 0x102229,
      alleyColor: 0x081317,
      zoneBgColor: 0x0a1c22,
      zoneBorderColor: 0x2dd4bf,
      hazeColor: 0x030b0d,
      hazeAlpha: 0.22,
      particleColor: 0x2dd4bf,
      atmosphereMode: 'spores',
    },
    mainRoad: { id: 'sublevel-trunk', x: 0, y: 620, width: 2200, height: 260 },
    sidewalks: [
      { id: 'catwalk-north', x: 0, y: 520, width: 2200, height: 100 },
      { id: 'catwalk-south', x: 0, y: 880, width: 2200, height: 100 },
    ],
    alleys: [
      { id: 'pump-bay-west', x: 460, y: 120, width: 280, height: 400 },
      { id: 'fiber-junction', x: 960, y: 980, width: 320, height: 400 },
    ],
    explorationZone: { id: 'reactor-sump-chamber', x: 1460, y: 140, width: 620, height: 380 },
    explorationLandmark: {
      id: 'sublevel-fiber-core',
      name: 'FIBER TRUNK JUNCTION',
      x: 1770,
      y: 330,
      radius: 64,
    },
    buildings: [
      { id: 'sub-bulkhead-nw', x: 40, y: 60, width: 420, height: 440, label: 'TURBINE VAULT A', accentColor: 0x2dd4bf },
      { id: 'sub-bulkhead-mid', x: 740, y: 60, width: 700, height: 440, label: 'CHILLER CORE 02', accentColor: 0x38bdf8, damaged: true },
      { id: 'sub-bulkhead-sw', x: 40, y: 1000, width: 900, height: 440, label: 'DRAINAGE CISTERN', accentColor: 0x2dd4bf },
      { id: 'sub-bulkhead-se', x: 1300, y: 1000, width: 840, height: 440, label: 'AUX POWER NODE', accentColor: 0xf43f5e, damaged: true },
    ],
    obstacles: [
      { id: 'sub-cap-north', x: 460, y: 60, width: 280, height: 60, kind: 'wall', accentColor: 0x1e293b },
      { id: 'sub-cap-east', x: 2080, y: 140, width: 70, height: 380, kind: 'wall', accentColor: 0x1e293b },
      { id: 'sub-cap-south', x: 960, y: 1420, width: 320, height: 60, kind: 'wall', accentColor: 0x1e293b },
      { id: 'sub-pillar-1', x: 640, y: 710, width: 54, height: 54, kind: 'pillar', accentColor: 0x2dd4bf },
      { id: 'sub-crate-1', x: 980, y: 650, width: 64, height: 52, kind: 'crate', accentColor: 0x38bdf8 },
      { id: 'sub-barricade-1', x: 1320, y: 760, width: 130, height: 36, kind: 'barricade', accentColor: 0xf43f5e },
      { id: 'sub-crate-2', x: 560, y: 240, width: 52, height: 52, kind: 'crate', accentColor: 0x2dd4bf },
      { id: 'sub-pillar-2', x: 1120, y: 1160, width: 54, height: 54, kind: 'pillar', accentColor: 0x2dd4bf },
    ],
    streetLights: [
      { id: 'sub-lamp-1', x: 240, y: 590, color: 0x2dd4bf, radius: 135 },
      { id: 'sub-lamp-2', x: 820, y: 590, color: 0x38bdf8, radius: 135 },
      { id: 'sub-lamp-3', x: 1440, y: 590, color: 0x2dd4bf, radius: 135 },
      { id: 'sub-lamp-4', x: 1770, y: 330, color: 0x38bdf8, radius: 170 },
    ],
    neonSigns: [
      { id: 'sub-sign-1', x: 220, y: 470, text: 'CRYO CONDUIT // SUB-04', color: '#2DD4BF', borderColor: 0x2dd4bf },
      { id: 'sub-sign-2', x: 1620, y: 495, text: 'FIBER JUNCTION ACCESS', color: '#38BDF8', borderColor: 0x38bdf8 },
    ],
    hazards: [
      {
        id: 'hazard-cryo-spill-w',
        label: 'CRYO-COOLANT SPILL',
        x: 780,
        y: 800,
        width: 140,
        height: 60,
        damagePerTick: 10,
        tickIntervalMs: 1000,
        color: 0x2dd4bf,
      },
      {
        id: 'hazard-cryo-spill-e',
        label: 'COOLANT VENT LEAK',
        x: 1580,
        y: 660,
        width: 130,
        height: 58,
        damagePerTick: 10,
        tickIntervalMs: 1000,
        color: 0x38bdf8,
      },
    ],
    securityDoors: [
      {
        id: 'door-sublevel-pump',
        label: 'BULKHEAD GATE 04-A',
        x: 470,
        y: 500,
        width: 260,
        height: 26,
        unlockRadius: 145,
        accentColor: 0x2dd4bf,
      },
      {
        id: 'door-reactor-vault',
        label: 'REACTOR CHAMBER AIRLOCK',
        x: 1580,
        y: 496,
        width: 260,
        height: 26,
        unlockRadius: 150,
        accentColor: 0x38bdf8,
      },
    ],
  },

  industrial_zone: {
    id: 'industrial_zone',
    name: 'ABANDONED INDUSTRIAL ZONE',
    sectorLabel: 'SECTOR 07 // DECOMMISSIONED SMELTER & CARGO YARD',
    worldWidth: 2400,
    worldHeight: 1600,
    playerSpawn: { x: 230, y: 800 },
    theme: {
      floorColor: 0x100b08,
      gridColor: 0x261a14,
      roadColor: 0x17100c,
      sidewalkColor: 0x211712,
      alleyColor: 0x140e0b,
      zoneBgColor: 0x1c120d,
      zoneBorderColor: 0xf59e0b,
      hazeColor: 0x140804,
      hazeAlpha: 0.16,
      particleColor: 0xfb923c,
      atmosphereMode: 'embers',
    },
    mainRoad: { id: 'foundry-rail-corridor', x: 0, y: 650, width: 2400, height: 300 },
    sidewalks: [
      { id: 'foundry-deck-north', x: 0, y: 540, width: 2400, height: 110 },
      { id: 'foundry-deck-south', x: 0, y: 950, width: 2400, height: 110 },
    ],
    alleys: [
      { id: 'smelter-bay-nw', x: 520, y: 120, width: 320, height: 420 },
      { id: 'cargo-alley-south', x: 1020, y: 1060, width: 380, height: 440 },
    ],
    explorationZone: { id: 'foundry-core-hall', x: 1580, y: 120, width: 700, height: 420 },
    explorationLandmark: {
      id: 'smelter-override-core',
      name: 'FURNACE CONTROL NEXUS',
      x: 1930,
      y: 310,
      radius: 70,
    },
    buildings: [
      { id: 'ind-smelter-1', x: 40, y: 80, width: 460, height: 440, label: 'BLAST FURNACE 01', accentColor: 0xf59e0b, damaged: true },
      { id: 'ind-assembly-mid', x: 860, y: 80, width: 700, height: 440, label: 'ROBOTICS MILL', accentColor: 0xf43f5e },
      { id: 'ind-warehouse-sw', x: 40, y: 1080, width: 960, height: 460, label: 'ORE PROCESSING', accentColor: 0xf59e0b, damaged: true },
      { id: 'ind-depot-se', x: 1420, y: 1080, width: 920, height: 460, label: 'HEAVY CARGO YARD', accentColor: 0xf43f5e },
    ],
    obstacles: [
      { id: 'ind-wall-n', x: 520, y: 60, width: 320, height: 60, kind: 'wall', accentColor: 0x44403c },
      { id: 'ind-wall-e', x: 2280, y: 120, width: 80, height: 420, kind: 'wall', accentColor: 0x44403c },
      { id: 'ind-wall-s', x: 1020, y: 1500, width: 380, height: 60, kind: 'wall', accentColor: 0x44403c },
      { id: 'ind-crane-veh-1', x: 540, y: 740, width: 146, height: 70, kind: 'vehicle', accentColor: 0xf59e0b },
      { id: 'ind-bar-1', x: 960, y: 840, width: 150, height: 38, kind: 'barricade', accentColor: 0xf43f5e },
      { id: 'ind-crate-1', x: 1360, y: 700, width: 64, height: 64, kind: 'crate', accentColor: 0xf59e0b },
      { id: 'ind-veh-2', x: 1780, y: 810, width: 150, height: 74, kind: 'vehicle', accentColor: 0xf43f5e },
      { id: 'ind-pillar-1', x: 1760, y: 240, width: 52, height: 52, kind: 'pillar', accentColor: 0xf59e0b },
    ],
    streetLights: [
      { id: 'ind-lamp-1', x: 260, y: 620, color: 0xf59e0b, radius: 140 },
      { id: 'ind-lamp-2', x: 920, y: 620, color: 0xf43f5e, radius: 140 },
      { id: 'ind-lamp-3', x: 1560, y: 620, color: 0xf59e0b, radius: 140 },
      { id: 'ind-lamp-4', x: 1930, y: 310, color: 0xf59e0b, radius: 175 },
    ],
    neonSigns: [
      { id: 'ind-sign-1', x: 260, y: 495, text: 'CAUTION // MOLTEN SLAG', color: '#F59E0B', borderColor: 0xf59e0b },
      { id: 'ind-sign-2', x: 1890, y: 495, text: 'FOUNDRY CORE CONTROL', color: '#F43F5E', borderColor: 0xf43f5e },
    ],
    hazards: [
      {
        id: 'hazard-slag-pit-1',
        label: 'SUPERHEATED SLAG',
        x: 740,
        y: 675,
        width: 135,
        height: 62,
        damagePerTick: 14,
        tickIntervalMs: 950,
        color: 0xf97316,
      },
      {
        id: 'hazard-slag-pit-2',
        label: 'THERMAL VENT',
        x: 1520,
        y: 865,
        width: 145,
        height: 60,
        damagePerTick: 14,
        tickIntervalMs: 950,
        color: 0xef4444,
      },
    ],
    securityDoors: [
      {
        id: 'door-foundry-control',
        label: 'SMELTER BLAST GATE',
        x: 1700,
        y: 500,
        width: 280,
        height: 28,
        unlockRadius: 155,
        accentColor: 0xf59e0b,
      },
    ],
  },

  cyber_research: {
    id: 'cyber_research',
    name: 'CYBER RESEARCH FACILITY',
    sectorLabel: 'SECTOR 11 // AEGIS BIO-NEURAL LABORATORY',
    worldWidth: 2200,
    worldHeight: 1500,
    playerSpawn: { x: 220, y: 750 },
    theme: {
      floorColor: 0x070614,
      gridColor: 0x1e1638,
      roadColor: 0x0e0c24,
      sidewalkColor: 0x171336,
      alleyColor: 0x0c091e,
      zoneBgColor: 0x130e2e,
      zoneBorderColor: 0xc084fc,
      hazeColor: 0x080417,
      hazeAlpha: 0.15,
      particleColor: 0xc084fc,
      atmosphereMode: 'data_motes',
    },
    mainRoad: { id: 'lab-atrium-hall', x: 0, y: 610, width: 2200, height: 280 },
    sidewalks: [
      { id: 'lab-wing-north', x: 0, y: 510, width: 2200, height: 100 },
      { id: 'lab-wing-south', x: 0, y: 890, width: 2200, height: 100 },
    ],
    alleys: [
      { id: 'stasis-corridor-nw', x: 480, y: 110, width: 260, height: 400 },
      { id: 'neural-archive-s', x: 940, y: 990, width: 340, height: 400 },
    ],
    explorationZone: { id: 'sovereign-data-vault', x: 1460, y: 120, width: 640, height: 390 },
    explorationLandmark: {
      id: 'neural-matrix-core',
      name: 'AEGIS NEURAL CORE',
      x: 1780,
      y: 315,
      radius: 66,
    },
    buildings: [
      { id: 'lab-biopod-nw', x: 40, y: 60, width: 420, height: 430, label: 'STASIS PODS 01-08', accentColor: 0xa855f7 },
      { id: 'lab-cleanroom-n', x: 760, y: 60, width: 680, height: 430, label: 'SYNTHESIS CHAMBER', accentColor: 0xf472b6 },
      { id: 'lab-cryo-sw', x: 40, y: 1010, width: 880, height: 430, label: 'GENOMIC ARCHIVE', accentColor: 0x38bdf8 },
      { id: 'lab-mainframe-se', x: 1300, y: 1010, width: 840, height: 430, label: 'AEGIS COMPUTE WING', accentColor: 0xa855f7 },
    ],
    obstacles: [
      { id: 'lab-wall-n', x: 480, y: 60, width: 260, height: 50, kind: 'wall', accentColor: 0x312e81 },
      { id: 'lab-wall-e', x: 2100, y: 120, width: 60, height: 390, kind: 'wall', accentColor: 0x312e81 },
      { id: 'lab-wall-s', x: 940, y: 1400, width: 340, height: 60, kind: 'wall', accentColor: 0x312e81 },
      { id: 'lab-pillar-1', x: 640, y: 720, width: 50, height: 50, kind: 'pillar', accentColor: 0xa855f7 },
      { id: 'lab-bar-1', x: 1040, y: 640, width: 120, height: 34, kind: 'barricade', accentColor: 0xf472b6 },
      { id: 'lab-crate-1', x: 1380, y: 790, width: 56, height: 56, kind: 'crate', accentColor: 0xa855f7 },
      { id: 'lab-pillar-2', x: 1620, y: 260, width: 48, height: 48, kind: 'pillar', accentColor: 0xf472b6 },
      { id: 'lab-pillar-3', x: 1940, y: 260, width: 48, height: 48, kind: 'pillar', accentColor: 0xf472b6 },
    ],
    streetLights: [
      { id: 'lab-lamp-1', x: 240, y: 580, color: 0xa855f7, radius: 140 },
      { id: 'lab-lamp-2', x: 860, y: 580, color: 0xf472b6, radius: 140 },
      { id: 'lab-lamp-3', x: 1480, y: 580, color: 0xa855f7, radius: 140 },
      { id: 'lab-lamp-4', x: 1780, y: 315, color: 0xf472b6, radius: 180 },
    ],
    neonSigns: [
      { id: 'lab-sign-1', x: 230, y: 470, text: 'BIO-NEURAL CLEARANCE IV', color: '#C084FC', borderColor: 0xa855f7 },
      { id: 'lab-sign-2', x: 1680, y: 488, text: 'SOVEREIGN DATA VAULT', color: '#F472B6', borderColor: 0xf472b6 },
    ],
    hazards: [
      {
        id: 'hazard-plasma-containment-1',
        label: 'PLASMA CONTAINMENT LEAK',
        x: 860,
        y: 785,
        width: 140,
        height: 60,
        damagePerTick: 16,
        tickIntervalMs: 900,
        color: 0xd946ef,
      },
      {
        id: 'hazard-plasma-containment-2',
        label: 'LASER EMITTER GRID',
        x: 1580,
        y: 650,
        width: 130,
        height: 55,
        damagePerTick: 16,
        tickIntervalMs: 900,
        color: 0xf43f5e,
      },
    ],
    securityDoors: [
      {
        id: 'door-lab-cleanroom',
        label: 'LASER CONTAINMENT DOOR',
        x: 1560,
        y: 485,
        width: 300,
        height: 26,
        unlockRadius: 150,
        accentColor: 0xa855f7,
      },
    ],
  },

  rooftop_district: {
    id: 'rooftop_district',
    name: 'ROOFTOP DISTRICT',
    sectorLabel: 'SECTOR 99 // ZENITH SPIRE SKYLINE',
    worldWidth: 2400,
    worldHeight: 1600,
    playerSpawn: { x: 240, y: 800 },
    theme: {
      floorColor: 0x040710,
      gridColor: 0x162238,
      roadColor: 0x0e1729,
      sidewalkColor: 0x18253f,
      alleyColor: 0x0b1322,
      zoneBgColor: 0x111a30,
      zoneBorderColor: 0xf43f5e,
      hazeColor: 0x040814,
      hazeAlpha: 0.12,
      particleColor: 0x38bdf8,
      atmosphereMode: 'high_wind',
    },
    mainRoad: { id: 'zenith-skybridge', x: 0, y: 650, width: 2400, height: 300 },
    sidewalks: [
      { id: 'skybridge-rail-n', x: 0, y: 550, width: 2400, height: 100 },
      { id: 'skybridge-rail-s', x: 0, y: 950, width: 2400, height: 100 },
    ],
    alleys: [
      { id: 'helipad-approach', x: 460, y: 140, width: 300, height: 410 },
      { id: 'antenna-catwalk-s', x: 980, y: 1050, width: 380, height: 410 },
    ],
    explorationZone: { id: 'broadcast-spire-pad', x: 1540, y: 130, width: 720, height: 420 },
    explorationLandmark: {
      id: 'last-signal-transmitter',
      name: 'THE LAST SIGNAL ARRAY',
      x: 1900,
      y: 330,
      radius: 74,
    },
    buildings: [
      { id: 'sky-void-nw', x: 40, y: 80, width: 400, height: 450, label: 'EXECUTIVE PENTHOUSE', accentColor: 0x22d3ee },
      { id: 'sky-void-mid', x: 780, y: 80, width: 740, height: 450, label: 'AEGIS COMMS TOWER', accentColor: 0xf43f5e },
      { id: 'sky-void-sw', x: 40, y: 1070, width: 920, height: 450, label: 'SOLAR COLLECTOR DECK', accentColor: 0x38bdf8 },
      { id: 'sky-void-se', x: 1380, y: 1070, width: 960, height: 450, label: 'DEFENSE TURRET PAD', accentColor: 0xf43f5e },
    ],
    obstacles: [
      { id: 'sky-guardrail-n', x: 460, y: 80, width: 300, height: 60, kind: 'wall', accentColor: 0x334155 },
      { id: 'sky-guardrail-e', x: 2260, y: 130, width: 80, height: 420, kind: 'wall', accentColor: 0x334155 },
      { id: 'sky-guardrail-s', x: 980, y: 1460, width: 380, height: 60, kind: 'wall', accentColor: 0x334155 },
      { id: 'sky-shuttle-1', x: 560, y: 740, width: 154, height: 74, kind: 'vehicle', accentColor: 0x22d3ee },
      { id: 'sky-bar-1', x: 960, y: 830, width: 140, height: 36, kind: 'barricade', accentColor: 0xf43f5e },
      { id: 'sky-crate-1', x: 1360, y: 710, width: 58, height: 58, kind: 'crate', accentColor: 0x38bdf8 },
      { id: 'sky-shuttle-2', x: 1840, y: 810, width: 160, height: 74, kind: 'vehicle', accentColor: 0xf43f5e },
      { id: 'sky-pillar-1', x: 1700, y: 240, width: 52, height: 52, kind: 'pillar', accentColor: 0xf43f5e },
    ],
    streetLights: [
      { id: 'sky-lamp-1', x: 260, y: 630, color: 0x22d3ee, radius: 145 },
      { id: 'sky-lamp-2', x: 900, y: 630, color: 0xf43f5e, radius: 145 },
      { id: 'sky-lamp-3', x: 1580, y: 630, color: 0x22d3ee, radius: 145 },
      { id: 'sky-lamp-4', x: 1900, y: 330, color: 0xf43f5e, radius: 190 },
    ],
    neonSigns: [
      { id: 'sky-sign-1', x: 250, y: 505, text: 'ZENITH SPIRE // 99F', color: '#22D3EE', borderColor: 0x22d3ee },
      { id: 'sky-sign-2', x: 1860, y: 505, text: 'THE LAST SIGNAL ARRAY', color: '#F43F5E', borderColor: 0xf43f5e },
    ],
    hazards: [
      {
        id: 'hazard-high-voltage-1',
        label: 'HIGH-VOLTAGE ARC COIL',
        x: 820,
        y: 685,
        width: 130,
        height: 60,
        damagePerTick: 18,
        tickIntervalMs: 850,
        color: 0xf43f5e,
      },
      {
        id: 'hazard-high-voltage-2',
        label: 'CAPACITOR SURGE FIELD',
        x: 1540,
        y: 860,
        width: 150,
        height: 60,
        damagePerTick: 18,
        tickIntervalMs: 850,
        color: 0x38bdf8,
      },
    ],
    securityDoors: [
      {
        id: 'door-spire-airlock',
        label: 'SPIRE BROADCAST AIRLOCK',
        x: 1680,
        y: 510,
        width: 280,
        height: 28,
        unlockRadius: 155,
        accentColor: 0xf43f5e,
      },
    ],
  },
};

export function getEnvironmentMap(environmentId?: EnvironmentId): EnvironmentMapConfig {
  if (environmentId && ENVIRONMENT_MAPS[environmentId]) {
    return ENVIRONMENT_MAPS[environmentId];
  }
  return ENVIRONMENT_MAPS.neon_city;
}

export function getEnvironmentColliders(environmentId?: EnvironmentId): RectArea[] {
  const map = getEnvironmentMap(environmentId);
  return [...map.buildings, ...map.obstacles];
}

export function clampToEnvironmentBounds(
  environmentId: EnvironmentId,
  x: number,
  y: number,
  halfSize = 16,
): WorldPoint {
  const map = getEnvironmentMap(environmentId);
  return {
    x: Math.max(halfSize, Math.min(map.worldWidth - halfSize, x)),
    y: Math.max(halfSize, Math.min(map.worldHeight - halfSize, y)),
  };
}

export function isPointInRect(px: number, py: number, rect: RectArea): boolean {
  return (
    px >= rect.x &&
    px <= rect.x + rect.width &&
    py >= rect.y &&
    py <= rect.y + rect.height
  );
}
