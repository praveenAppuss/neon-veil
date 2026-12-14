export type EnemyArchetypeId =
  | 'security_drone'
  | 'cyber_soldier'
  | 'heavy_unit'
  | 'assassin'
  | 'heavy_guard'
  | 'ranged_hunter'
  | 'elite_commander';

export type EnemyBehaviorProfile = 'balanced' | 'rusher' | 'heavy' | 'kiter' | 'commander';

export interface EnemyArchetypeConfig {
  id: EnemyArchetypeId;
  name: string;
  behaviorProfile: EnemyBehaviorProfile;
  maxHp: number;
  moveSpeed: number;
  detectionRadius: number;
  attackRange: number;
  preferredMinRange: number;
  attackCooldownMs: number;
  attackRecoveryMs: number;
  attackDamage: number;
  contactDamage: number;
  projectileSpeed: number;
  projectileSpreadCount: number;
  burstSpreadRad: number;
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
    behaviorProfile: 'balanced',
    maxHp: 55,
    moveSpeed: 145,
    detectionRadius: 340,
    attackRange: 215,
    preferredMinRange: 80,
    attackCooldownMs: 1100,
    attackRecoveryMs: 260,
    attackDamage: 10,
    contactDamage: 8,
    projectileSpeed: 420,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0x38bdf8,
    projectileRadius: 4,
    bodyRadius: 13,
    primaryColor: 0x1e293b,
    accentColor: 0x22d3ee,
  },
  cyber_soldier: {
    id: 'cyber_soldier',
    name: 'Cyber Soldier',
    behaviorProfile: 'balanced',
    maxHp: 95,
    moveSpeed: 122,
    detectionRadius: 390,
    attackRange: 295,
    preferredMinRange: 170,
    attackCooldownMs: 920,
    attackRecoveryMs: 240,
    attackDamage: 14,
    contactDamage: 10,
    projectileSpeed: 500,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0xfb7185,
    projectileRadius: 4,
    bodyRadius: 14,
    primaryColor: 0x1b2234,
    accentColor: 0xf43f5e,
  },
  heavy_unit: {
    id: 'heavy_unit',
    name: 'Heavy Security Unit',
    behaviorProfile: 'heavy',
    maxHp: 210,
    moveSpeed: 78,
    detectionRadius: 360,
    attackRange: 255,
    preferredMinRange: 105,
    attackCooldownMs: 1650,
    attackRecoveryMs: 380,
    attackDamage: 24,
    contactDamage: 16,
    projectileSpeed: 380,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0xc084fc,
    projectileRadius: 6,
    bodyRadius: 18,
    primaryColor: 0x161b2c,
    accentColor: 0xa855f7,
  },
  assassin: {
    id: 'assassin',
    name: 'Cyber Assassin',
    behaviorProfile: 'rusher',
    maxHp: 72,
    moveSpeed: 212,
    detectionRadius: 430,
    attackRange: 135,
    preferredMinRange: 36,
    attackCooldownMs: 560,
    attackRecoveryMs: 150,
    attackDamage: 16,
    contactDamage: 18,
    projectileSpeed: 640,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0xf43f5e,
    projectileRadius: 3.5,
    bodyRadius: 13,
    primaryColor: 0x240f1d,
    accentColor: 0xfb7185,
  },
  heavy_guard: {
    id: 'heavy_guard',
    name: 'Heavy Guard',
    behaviorProfile: 'heavy',
    maxHp: 245,
    moveSpeed: 74,
    detectionRadius: 370,
    attackRange: 265,
    preferredMinRange: 110,
    attackCooldownMs: 1550,
    attackRecoveryMs: 380,
    attackDamage: 26,
    contactDamage: 18,
    projectileSpeed: 400,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0xf59e0b,
    projectileRadius: 6.5,
    bodyRadius: 19,
    primaryColor: 0x1c1917,
    accentColor: 0xf59e0b,
  },
  ranged_hunter: {
    id: 'ranged_hunter',
    name: 'Ranged Hunter',
    behaviorProfile: 'kiter',
    maxHp: 82,
    moveSpeed: 136,
    detectionRadius: 460,
    attackRange: 380,
    preferredMinRange: 225,
    attackCooldownMs: 1080,
    attackRecoveryMs: 280,
    attackDamage: 18,
    contactDamage: 8,
    projectileSpeed: 650,
    projectileSpreadCount: 1,
    burstSpreadRad: 0,
    projectileColor: 0x10b981,
    projectileRadius: 4,
    bodyRadius: 13,
    primaryColor: 0x0f2622,
    accentColor: 0x34d399,
  },
  elite_commander: {
    id: 'elite_commander',
    name: 'Elite Commander',
    behaviorProfile: 'commander',
    maxHp: 195,
    moveSpeed: 118,
    detectionRadius: 440,
    attackRange: 325,
    preferredMinRange: 145,
    attackCooldownMs: 1220,
    attackRecoveryMs: 300,
    attackDamage: 15,
    contactDamage: 14,
    projectileSpeed: 490,
    projectileSpreadCount: 3,
    burstSpreadRad: 0.28,
    projectileColor: 0xc084fc,
    projectileRadius: 4.5,
    bodyRadius: 17,
    primaryColor: 0x1e1336,
    accentColor: 0xe879f9,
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
