export { GameBridge } from './bridge/GameBridge';
export { createPhaserConfig, type NeonVeilEngineConfigOptions } from './config/gameConfig';
export {
  createNeonVeilGame,
  type CreateNeonVeilGameOptions,
  type NeonVeilGameInstance,
} from './core/createNeonVeilGame';
export { BootScene } from './scenes/BootScene';
export { PreloaderScene } from './scenes/PreloaderScene';
export { MainMenuScene } from './scenes/MainMenuScene';
export { ForgottenDistrictScene } from './scenes/ForgottenDistrictScene';
export { PlayerCharacter, PLAYER_MOVE_SPEED } from './entities/PlayerCharacter';
export { RemotePlayerAvatar, interpolateRemotePosition } from './entities/RemotePlayerAvatar';
export { EnemyUnit } from './entities/EnemyUnit';
export { BossEntity } from './entities/BossEntity';
export {
  InputController,
  computeNormalizedMovementVector,
  type MovementVector,
} from './systems/InputController';
export { CameraController, type CameraBoundsConfig } from './systems/CameraController';
export { EnvironmentManager } from './systems/EnvironmentManager';
export { AtmosphereSystem } from './systems/AtmosphereSystem';
export { CombatSystem } from './systems/CombatSystem';
export { CoopSyncController } from './systems/CoopSyncController';
export { WeaponSystem } from './systems/WeaponSystem';
export { HealthSystem, type HealthSystemConfig } from './systems/HealthSystem';
export { DamageSystem, type CombatTargetKind } from './systems/DamageSystem';
export { ProjectileSystem } from './systems/ProjectileSystem';
export { EnemyAISystem } from './systems/EnemyAISystem';
export { BossSystem, getBossXpBonus } from './systems/BossSystem';
export {
  BossStateTracker,
  computeBossIncomingDamage,
  computeRadialPatternAngles,
  selectBossAbility,
  type BossAbilityKind,
  type BossDamageOutcome,
  type BossShieldState,
} from './systems/bossLogic';
export { CombatVfxSystem } from './systems/CombatVfxSystem';
export { AudioManager, audioManager, type SfxEventRecord } from './systems/AudioManager';
export {
  CombatAudioSystem,
  type CombatAudioCue,
  type CombatAudioEvent,
} from './systems/CombatAudioSystem';
export { PlayerStatsSystem } from './systems/PlayerStatsSystem';
export { MissionManager, computeLevelFromXp } from './systems/MissionManager';
export { WaveManager, type WaveManagerCallbacks } from './systems/WaveManager';
export { MissionInteractables } from './entities/MissionInteractables';
export {
  MISSION_CATALOG,
  getMissionConfig,
  type MissionConfig,
  type MissionWaveConfig,
  type MissionObjectiveConfig,
} from './config/missions';
export {
  WEAPON_CONFIGS,
  WEAPON_SLOT_MAP,
  buildWeaponConfig,
  accuracyToSpreadRad,
  type WeaponConfig,
} from './config/weapons';
export {
  ENEMY_ARCHETYPES,
  FORGOTTEN_DISTRICT_ENEMY_SPAWNS,
  type EnemyArchetypeConfig,
  type EnemyArchetypeId,
} from './config/enemies';
export {
  hasLineOfSight,
  segmentIntersectsRect,
  selectEnemyBehavior,
  computeObstacleSteeredDirection,
  type EnemyBehaviorState,
} from './world/lineOfSight';
export {
  FORGOTTEN_DISTRICT_MAP,
  getDistrictColliders,
  clampToDistrictBounds,
  type RectArea,
  type BuildingBlock,
  type ObstacleProp,
} from './world/forgottenDistrictMap';
export {
  ENVIRONMENT_MAPS,
  getEnvironmentMap,
  getEnvironmentColliders,
  clampToEnvironmentBounds,
  isPointInRect,
  type EnvironmentMapConfig,
  type EnvironmentVisualTheme,
  type HazardZoneSpec,
  type SecurityDoorSpec,
} from './world/environments';
