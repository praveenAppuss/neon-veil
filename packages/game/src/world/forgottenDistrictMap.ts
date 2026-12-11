export interface RectArea {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuildingBlock extends RectArea {
  label?: string;
  accentColor: number;
  damaged?: boolean;
}

export interface ObstacleProp extends RectArea {
  kind: 'vehicle' | 'barricade' | 'crate' | 'pillar' | 'wall';
  accentColor: number;
}

export interface StreetLightSpec {
  id: string;
  x: number;
  y: number;
  color: number;
  radius: number;
}

export interface NeonSignSpec {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  borderColor: number;
}

export interface ExplorationLandmark {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export const FORGOTTEN_DISTRICT_MAP = {
  worldWidth: 2400,
  worldHeight: 1600,
  playerSpawn: { x: 240, y: 800 } satisfies WorldPoint,
  mainRoad: { id: 'main-road', x: 0, y: 660, width: 2400, height: 280 } satisfies RectArea,
  sidewalks: [
    { id: 'sidewalk-north', x: 0, y: 540, width: 2400, height: 120 },
    { id: 'sidewalk-south', x: 0, y: 940, width: 2400, height: 120 },
  ] satisfies RectArea[],
  alleys: [
    { id: 'nw-maintenance-alley', x: 420, y: 120, width: 220, height: 420 },
    { id: 'mid-east-passage', x: 1120, y: 360, width: 420, height: 180 },
    { id: 'south-transit-alley', x: 880, y: 1060, width: 400, height: 440 },
  ] satisfies RectArea[],
  explorationZone: {
    id: 'substation-courtyard',
    x: 1540,
    y: 120,
    width: 740,
    height: 420,
  } satisfies RectArea,
  explorationLandmark: {
    id: 'relay-beacon-shrine',
    name: 'DORMANT RELAY NODE 01',
    x: 1910,
    y: 310,
    radius: 68,
  } satisfies ExplorationLandmark,
  buildings: [
    {
      id: 'bldg-west-apartments',
      x: 40,
      y: 80,
      width: 380,
      height: 440,
      label: 'HAB-BLOCK 04',
      accentColor: 0x22d3ee,
      damaged: true,
    },
    {
      id: 'bldg-central-synth',
      x: 640,
      y: 80,
      width: 480,
      height: 440,
      label: 'SYNTH-TRANSIT HQ',
      accentColor: 0xa855f7,
      damaged: true,
    },
    {
      id: 'bldg-mid-north',
      x: 1120,
      y: 80,
      width: 420,
      height: 280,
      label: 'GRID RELAY ANNEX',
      accentColor: 0x22d3ee,
    },
    {
      id: 'bldg-sw-warehouse',
      x: 40,
      y: 1080,
      width: 840,
      height: 460,
      label: 'CARGO DEPOT 09',
      accentColor: 0xf43f5e,
      damaged: true,
    },
    {
      id: 'bldg-se-complex',
      x: 1280,
      y: 1080,
      width: 1060,
      height: 460,
      label: 'VEIL SECURITY BASTION',
      accentColor: 0xa855f7,
    },
  ] satisfies BuildingBlock[],
  obstacles: [
    // Perimeter boundary walls around open alleys/exploration area
    { id: 'wall-north-alley-cap', x: 420, y: 60, width: 220, height: 60, kind: 'wall', accentColor: 0x334155 },
    { id: 'wall-courtyard-north', x: 1540, y: 60, width: 820, height: 60, kind: 'wall', accentColor: 0x334155 },
    { id: 'wall-courtyard-east', x: 2280, y: 120, width: 80, height: 420, kind: 'wall', accentColor: 0x334155 },
    { id: 'wall-courtyard-south-left', x: 1540, y: 500, width: 200, height: 36, kind: 'wall', accentColor: 0x22d3ee },
    { id: 'wall-courtyard-south-right', x: 1980, y: 500, width: 300, height: 36, kind: 'wall', accentColor: 0x22d3ee },
    { id: 'wall-south-alley-cap', x: 880, y: 1500, width: 400, height: 60, kind: 'wall', accentColor: 0x334155 },

    // Abandoned vehicles & road barricades along the Main Road
    { id: 'veh-west-sedan', x: 490, y: 720, width: 128, height: 64, kind: 'vehicle', accentColor: 0x22d3ee },
    { id: 'bar-road-check-1', x: 760, y: 845, width: 140, height: 36, kind: 'barricade', accentColor: 0xf43f5e },
    { id: 'veh-mid-carrier', x: 1180, y: 745, width: 152, height: 72, kind: 'vehicle', accentColor: 0xa855f7 },
    { id: 'bar-road-check-2', x: 1510, y: 690, width: 130, height: 34, kind: 'barricade', accentColor: 0xf43f5e },
    { id: 'veh-east-cruiser', x: 1860, y: 825, width: 132, height: 66, kind: 'vehicle', accentColor: 0x22d3ee },
    { id: 'bar-east-end', x: 2210, y: 730, width: 90, height: 140, kind: 'barricade', accentColor: 0xf43f5e },

    // Alley & exploration zone props
    { id: 'crate-nw-1', x: 450, y: 260, width: 52, height: 52, kind: 'crate', accentColor: 0x22d3ee },
    { id: 'crate-nw-2', x: 560, y: 190, width: 48, height: 48, kind: 'crate', accentColor: 0xa855f7 },
    { id: 'crate-south-1', x: 930, y: 1220, width: 56, height: 56, kind: 'crate', accentColor: 0xf43f5e },
    { id: 'veh-south-van', x: 1090, y: 1320, width: 130, height: 68, kind: 'vehicle', accentColor: 0xa855f7 },
    { id: 'pillar-courtyard-w', x: 1680, y: 230, width: 48, height: 48, kind: 'pillar', accentColor: 0x22d3ee },
    { id: 'pillar-courtyard-e', x: 2100, y: 230, width: 48, height: 48, kind: 'pillar', accentColor: 0x22d3ee },
    { id: 'crate-courtyard-ne', x: 2140, y: 400, width: 56, height: 56, kind: 'crate', accentColor: 0xa855f7 },
    { id: 'beacon-core-pedestal', x: 1882, y: 282, width: 56, height: 56, kind: 'pillar', accentColor: 0xa855f7 },
  ] satisfies ObstacleProp[],
  streetLights: [
    { id: 'lamp-1', x: 180, y: 636, color: 0x22d3ee, radius: 130 },
    { id: 'lamp-2', x: 660, y: 636, color: 0xa855f7, radius: 130 },
    { id: 'lamp-3', x: 1140, y: 636, color: 0x22d3ee, radius: 130 },
    { id: 'lamp-4', x: 1620, y: 636, color: 0xa855f7, radius: 130 },
    { id: 'lamp-5', x: 2100, y: 636, color: 0x22d3ee, radius: 130 },
    { id: 'lamp-6', x: 420, y: 964, color: 0xa855f7, radius: 125 },
    { id: 'lamp-7', x: 1040, y: 964, color: 0x22d3ee, radius: 125 },
    { id: 'lamp-8', x: 1760, y: 964, color: 0xf43f5e, radius: 120 },
    { id: 'lamp-9', x: 1910, y: 310, color: 0xa855f7, radius: 170 },
  ] satisfies StreetLightSpec[],
  neonSigns: [
    { id: 'sign-sector', x: 230, y: 500, text: 'SECTOR 01 // RESTRICTED', color: '#22D3EE', borderColor: 0x22d3ee },
    { id: 'sign-transit', x: 880, y: 500, text: 'MAG-LEV CLOSED', color: '#F43F5E', borderColor: 0xf43f5e },
    { id: 'sign-courtyard', x: 1860, y: 472, text: 'SIGNAL RELAY COURTYARD', color: '#A855F7', borderColor: 0xa855f7 },
    { id: 'sign-bastion', x: 1580, y: 1105, text: 'VEIL AUTOMATED ZONE', color: '#22D3EE', borderColor: 0x22d3ee },
  ] satisfies NeonSignSpec[],
} as const;

export function getDistrictColliders(): RectArea[] {
  return [...FORGOTTEN_DISTRICT_MAP.buildings, ...FORGOTTEN_DISTRICT_MAP.obstacles];
}

export function clampToDistrictBounds(
  x: number,
  y: number,
  halfSize = 16,
): WorldPoint {
  return {
    x: Math.max(halfSize, Math.min(FORGOTTEN_DISTRICT_MAP.worldWidth - halfSize, x)),
    y: Math.max(halfSize, Math.min(FORGOTTEN_DISTRICT_MAP.worldHeight - halfSize, y)),
  };
}
