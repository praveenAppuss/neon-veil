import Phaser from 'phaser';
import type { GraphicsQuality } from '@neon-veil/shared';
import { FORGOTTEN_DISTRICT_MAP } from '../world/forgottenDistrictMap';

interface RainParticle {
  x: number;
  y: number;
  speed: number;
  length: number;
}

/**
 * Lightweight procedural lighting pools, atmospheric fog, and optional
 * rain overlay tailored for smooth 60 FPS desktop browser performance.
 */
export class AtmosphereSystem {
  private readonly scene: Phaser.Scene;
  private readonly lightGlows: Phaser.GameObjects.Shape[] = [];
  private readonly rainGraphics: Phaser.GameObjects.Graphics;
  private readonly rainDrops: RainParticle[] = [];
  private quality: GraphicsQuality = 'high';
  private paused = false;

  constructor(scene: Phaser.Scene, quality: GraphicsQuality = 'high') {
    this.scene = scene;
    this.quality = quality;

    // Street light & landmark ambient pools
    for (const lamp of FORGOTTEN_DISTRICT_MAP.streetLights) {
      const glow = scene.add
        .circle(lamp.x, lamp.y, lamp.radius, lamp.color, 0.075)
        .setDepth(4)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.lightGlows.push(glow);
    }

    // Subtle dark atmospheric shadow vignette fixed to camera
    const { width, height } = scene.scale;
    const haze = scene.add
      .rectangle(width / 2, height / 2, width * 1.6, height * 1.6, 0x050814, 0.14)
      .setScrollFactor(0)
      .setDepth(40);
    this.lightGlows.push(haze);

    this.rainGraphics = scene.add.graphics().setScrollFactor(0).setDepth(42);
    this.rebuildRainPool();
  }

  public setQuality(quality: GraphicsQuality): void {
    if (this.quality === quality) {
      return;
    }
    this.quality = quality;
    this.rebuildRainPool();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public update(deltaMs: number): void {
    if (this.paused || this.rainDrops.length === 0) {
      return;
    }

    const dt = deltaMs / 1000;
    const { width, height } = this.scene.scale;

    this.rainGraphics.clear();
    this.rainGraphics.lineStyle(1, 0x67e8f9, 0.2);

    for (const drop of this.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.14 * dt;

      if (drop.y > height + 20) {
        drop.y = -20;
        drop.x = Math.random() * (width + 120);
      }
      if (drop.x < -40) {
        drop.x = width + 20;
      }

      this.rainGraphics.lineBetween(drop.x, drop.y, drop.x - 3, drop.y + drop.length);
    }
  }

  public destroy(): void {
    this.rainGraphics.destroy();
    for (const glow of this.lightGlows) {
      glow.destroy();
    }
    this.lightGlows.length = 0;
    this.rainDrops.length = 0;
  }

  private rebuildRainPool(): void {
    this.rainDrops.length = 0;
    this.rainGraphics.clear();

    const countByQuality: Record<GraphicsQuality, number> = {
      low: 0,
      medium: 28,
      high: 56,
      ultra: 84,
    };

    const targetCount = countByQuality[this.quality];
    const width = this.scene.scale.width || 1280;
    const height = this.scene.scale.height || 720;

    for (let i = 0; i < targetCount; i += 1) {
      this.rainDrops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 440 + Math.random() * 220,
        length: 12 + Math.random() * 14,
      });
    }
  }
}
