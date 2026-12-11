import type { RectArea } from '../world/forgottenDistrictMap';

/**
 * Liang-Barsky segment-vs-AABB intersection check.
 * Returns true if segment (x1,y1)->(x2,y2) intersects the rectangle.
 */
export function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: Pick<RectArea, 'x' | 'y' | 'width' | 'height'>,
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;

  let tMin = 0;
  let tMax = 1;

  const checks: Array<[number, number]> = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.width - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.height - y1],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) {
        return false;
      }
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) {
          return false;
        }
        if (r > tMin) {
          tMin = r;
        }
      } else {
        if (r < tMin) {
          return false;
        }
        if (r < tMax) {
          tMax = r;
        }
      }
    }
  }

  return tMin <= tMax;
}

/**
 * Returns true when no solid obstacle blocks line-of-sight between two points.
 */
export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: readonly Pick<RectArea, 'x' | 'y' | 'width' | 'height'>[],
): boolean {
  for (const box of obstacles) {
    if (segmentIntersectsRect(x1, y1, x2, y2, box)) {
      return false;
    }
  }
  return true;
}

export type EnemyBehaviorState = 'patrol' | 'chase' | 'attack' | 'retreat';

export interface AiDecisionInput {
  distanceToPlayer: number;
  detectionRadius: number;
  attackRange: number;
  preferredMinRange: number;
  hasLineOfSight: boolean;
  wasAlerted: boolean;
}

/**
 * Pure AI state selector ensuring enemies never attack through walls and
 * return to patrol when the player exits detection/leash range.
 */
export function selectEnemyBehavior(input: AiDecisionInput): EnemyBehaviorState {
  const leashRadius = input.detectionRadius * 1.25;
  const inDetection = input.wasAlerted
    ? input.distanceToPlayer <= leashRadius
    : input.distanceToPlayer <= input.detectionRadius;

  if (!inDetection) {
    return 'patrol';
  }

  if (!input.hasLineOfSight) {
    return input.wasAlerted ? 'chase' : 'patrol';
  }

  if (input.distanceToPlayer < input.preferredMinRange) {
    return 'retreat';
  }

  if (input.distanceToPlayer <= input.attackRange) {
    return 'attack';
  }

  return 'chase';
}
