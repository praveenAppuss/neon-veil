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
export {
  InputController,
  computeNormalizedMovementVector,
  type MovementVector,
} from './systems/InputController';
export { CameraController, type CameraBoundsConfig } from './systems/CameraController';
export { AtmosphereSystem } from './systems/AtmosphereSystem';
export {
  FORGOTTEN_DISTRICT_MAP,
  getDistrictColliders,
  clampToDistrictBounds,
  type RectArea,
  type BuildingBlock,
  type ObstacleProp,
} from './world/forgottenDistrictMap';
