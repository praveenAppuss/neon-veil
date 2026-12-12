import Phaser from 'phaser';
import type { GraphicsQuality } from '@neon-veil/shared';
import { getEnvironmentMap, type EnvironmentMapConfig } from './environments';
import { renderEnvironmentWorld } from './EnvironmentRenderer';

/**
 * Backward-compatible wrapper rendering The Forgotten District (`neon_city`).
 */
export function buildForgottenDistrictWorld(scene: Phaser.Scene): Phaser.Physics.Arcade.StaticGroup {
  const neonCity: EnvironmentMapConfig = getEnvironmentMap('neon_city');
  return renderEnvironmentWorld(scene, neonCity).colliders;
}

export function getAtmosphereConfigForQuality(quality: GraphicsQuality): number {
  switch (quality) {
    case 'low':
      return 0;
    case 'medium':
      return 28;
    case 'high':
      return 64;
    case 'ultra':
      return 100;
  }
}
