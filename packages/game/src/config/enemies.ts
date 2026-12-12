export type EnemyArchetypeId = 'security_drone' | 'cyber_soldier' | 'heavy_unit';

export interface EnemyArchetypeConfig {
  id: EnemyArchetypeId;
  name: string;
  maxHp: number;
  moveSpeed: number;
  detectionRadius: number;
  attackRange: number;
  preferredMinRange: number;
  attackCooldownMs: number;
  attackDamage: number;
  contactDamage: number;
  projectileSpeed: number;
  projectileColor: number;
  projectileRadius: number;
  bodyRadius: number;
  primaryColor: number;
  accentColor: number;
}

export interface EnemySpawnSpec {
  id: string;
  archetype: EnemyArchetypeId;
  waypoints: Array<{ x: number; y: number }>;
}

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, EnemyArchetypeConfig> = {
  security_drone: {
    id: 'security_drone',
    name: 'Security Drone',
    maxHp: 55,
    moveSpeed: 145,
    detectionRadius: 340,
    attackRange: 215,
    preferredMinRange: 80,
    attackCooldownMs: 1100,
    attackDamage: 10,
    contactDamage: 8,
    projectileSpeed: 420,
    projectileColor: 0x38bdf8,
    projectileRadius: 4,
    bodyRadius: 13,
    primaryColor: 0x1e293b,
    accentColor: 0x22d3ee,
  },
  cyber_soldier: {
    id: 'cyber_soldier',
    name: 'Cyber Soldier',
    maxHp: 95,
    moveSpeed: 120,
    detectionRadius: 390,
    attackRange: 295,
    preferredMinRange: 170,
    attackCooldownMs: 920,
    attackDamage: 14,
    contactDamage: 10,
    projectileSpeed: 500,
    projectileColor: 0xfb7185,
    projectileRadius: 4,
    bodyRadius: 14,
    primaryColor: 0x1b2234,
    accentColor: 0xf43f5e,
  },
  heavy_unit: {
    id: 'heavy_unit',
    name: 'Heavy Security Unit',
    maxHp: 210,
    moveSpeed: 78,
    detectionRadius: 360,
    attackRange: 255,
    preferredMinRange: 105,
    attackCooldownMs: 1650,
    attackDamage: 24,
    contactDamage: 16,
    projectileSpeed: 380,
    projectileColor: 0xc084fc,
    projectileRadius: 6,
    bodyRadius: 18,
    primaryColor: 0x161b2c,
    accentColor: 0xa855f7,
  },
};

export const FORGOTTEN_DISTRICT_ENEMY_SPAWNS: EnemySpawnSpec[] = [
  {
    id: 'drone-road-west',
    archetype: 'security_drone',
    waypoints: [
      { x: 670, y: 800 },
      { x: 960, y: 760 },
    ],
  },
  {
    id: 'drone-nw-alley',
    archetype: 'security_drone',
    waypoints: [
      { x: 525, y: 450 },
      { x: 525, y: 170 },
    ],
  },
  {
    id: 'soldier-road-mid',
    archetype: 'cyber_soldier',
    waypoints: [
      { x: 1390, y: 815 },
      { x: 1680, y: 815 },
    ],
  },
  {
    id: 'soldier-south-alley',
    archetype: 'cyber_soldier',
    waypoints: [
      { x: 1020, y: 1130 },
      { x: 1020, y: 1390 },
    ],
  },
  {
    id: 'heavy-road-east',
    archetype: 'heavy_unit',
    waypoints: [
      { x: 1990, y: 740 },
      { x: 2120, y: 860 },
    ],
  },
  {
    id: 'heavy-courtyard',
    archetype: 'heavy_unit',
    waypoints: [
      { x: 1760, y: 360 },
      { x: 2050, y: 360 },
    ],
  },
];
