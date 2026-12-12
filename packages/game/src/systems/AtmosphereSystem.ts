import Phaser from 'phaser';
import type { GraphicsQuality } from '@neon-veil/shared';
import { getEnvironmentMap, type EnvironmentMapConfig } from '../world/environments';

interface AtmosphericParticle {
  x: number;
  y: number;
  speed: number;
  length: number;
}

/**
 * Lightweight procedural lighting pools, atmospheric fog, and environment-tuned
 * weather/particle overlays (rain, spores, embers, data motes, high wind).
 */
export class AtmosphereSystem {
  private readonly scene: Phaser.Scene;
  private readonly lightGlows: Phaser.GameObjects.Shape[] = [];
  private readonly particleGraphics: Phaser.GameObjects.Graphics;
  private readonly particles: AtmosphericParticle[] = [];
  private readonly particleColor: number;
  private readonly mode: EnvironmentMapConfig['theme']['atmosphereMode'];
  private quality: GraphicsQuality = 'high';
  private paused = false;

  constructor(
    scene: Phaser.Scene,
    quality: GraphicsQuality = 'high',
    environmentConfig?: EnvironmentMapConfig,
  ) {
    this.scene = scene;
    this.quality = quality;
    const env = environmentConfig ?? getEnvironmentMap('neon_city');
    this.particleColor = env.theme.particleColor;
    this.mode = env.theme.atmosphereMode;

    for (const lamp of env.streetLights) {
      const glow = scene.add
        .circle(lamp.x, lamp.y, lamp.radius, lamp.color, 0.08)
        .setDepth(4)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.lightGlows.push(glow);
    }

    const { width, height } = scene.scale;
    const haze = scene.add
      .rectangle(width / 2, height / 2, width * 1.6, height * 1.6, env.theme.hazeColor, env.theme.hazeAlpha)
      .setScrollFactor(0)
      .setDepth(40);
    this.lightGlows.push(haze);

    this.particleGraphics = scene.add.graphics().setScrollFactor(0).setDepth(42);
    this.rebuildParticlePool();
  }

  public setQuality(quality: GraphicsQuality): void {
    if (this.quality === quality) {
      return;
    }
    this.quality = quality;
    this.rebuildParticlePool();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public update(deltaMs: number): void {
    if (this.paused || this.particles.length === 0) {
      return;
    }

    const dt = deltaMs / 1000;
    const { width, height } = this.scene.scale;

    this.particleGraphics.clear();
    this.particleGraphics.lineStyle(1.2, this.particleColor, 0.24);
    this.particleGraphics.fillStyle(this.particleColor, 0.35);

    for (const drop of this.particles) {
      if (this.mode === 'embers' || this.mode === 'spores') {
        drop.y -= drop.speed * 0.28 * dt;
        drop.x += Math.sin(drop.y * 0.03) * 18 * dt;
        if (drop.y < -20) {
          drop.y = height + 20;
          drop.x = Math.random() * width;
        }
        this.particleGraphics.fillCircle(drop.x, drop.y, 1.6);
      } else if (this.mode === 'data_motes') {
        drop.y += drop.speed * 0.22 * dt;
        if (drop.y > height + 20) {
          drop.y = -20;
          drop.x = Math.random() * width;
        }
        this.particleGraphics.fillRect(drop.x, drop.y, 2.5, 4);
      } else {
        const windSlope = this.mode === 'high_wind' ? 0.34 : 0.14;
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * windSlope * dt;
        if (drop.y > height + 20) {
          drop.y = -20;
          drop.x = Math.random() * (width + 140);
        }
        if (drop.x < -40) {
          drop.x = width + 20;
        }
        this.particleGraphics.lineBetween(
          drop.x,
          drop.y,
          drop.x - (this.mode === 'high_wind' ? 7 : 3),
          drop.y + drop.length,
        );
      }
    }
  }

  public destroy(): void {
    this.particleGraphics.destroy();
    for (const glow of this.lightGlows) {
      glow.destroy();
    }
    this.lightGlows.length = 0;
    this.particles.length = 0;
  }

  private rebuildParticlePool(): void {
    this.particles.length = 0;
    this.particleGraphics.clear();

    const dropCount =
      this.quality === 'low'
        ? 0
        : this.quality === 'medium'
          ? 28
          : this.quality === 'high'
            ? 64
            : 100;

    const { width, height } = this.scene.scale;
    for (let i = 0; i < dropCount; i += 1) {
      this.particles.push({
        x: Math.random() * (width + 100),
        y: Math.random() * height,
        speed: 440 + Math.random() * 240,
        length: 10 + Math.random() * 12,
      });
    }
  }
}
