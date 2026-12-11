import Phaser from 'phaser';

export interface CameraBoundsConfig {
  worldWidth: number;
  worldHeight: number;
}

/**
 * Manages smooth camera follow, world bounds, deadzone, and responsive zoom
 * across desktop and scaled canvas sizes without jitter.
 */
export class CameraController {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly scaleManager: Phaser.Scale.ScaleManager;

  constructor(
    scene: Phaser.Scene,
    target: Phaser.GameObjects.GameObject,
    bounds: CameraBoundsConfig,
  ) {
    this.camera = scene.cameras.main;
    this.scaleManager = scene.scale;

    this.camera.setBounds(0, 0, bounds.worldWidth, bounds.worldHeight);
    this.camera.startFollow(target, true, 0.12, 0.12);
    this.camera.setDeadzone(84, 52);
    this.updateZoom();

    this.scaleManager.on('resize', this.handleResize, this);
  }

  private handleResize(): void {
    this.updateZoom();
  }

  public updateZoom(): void {
    const width = this.camera.width || 1280;
    const zoom = width < 760 ? 0.9 : 1.05;
    this.camera.setZoom(zoom);
  }

  public destroy(): void {
    this.scaleManager.off('resize', this.handleResize, this);
    this.camera.stopFollow();
  }
}
