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

export type EnemyBehaviorState =
  | 'idle'
  | 'patrol'
  | 'detection'
  | 'chase'
  | 'attack'
  | 'retreat'
  | 'search'
  | 'take_damage'
  | 'death';

export interface AiDecisionInput {
  distanceToPlayer: number;
  detectionRadius: number;
  attackRange: number;
  preferredMinRange: number;
  hasLineOfSight: boolean;
  wasAlerted: boolean;
  isDead?: boolean;
  isStaggered?: boolean;
  isIdleAtWaypoint?: boolean;
  detectionTelegraphActive?: boolean;
  hasSearchTarget?: boolean;
  timeSinceLostSightMs?: number;
  searchDurationMs?: number;
}

/**
 * Pure AI state selector managing all 9 tactical states while ensuring enemies
 * never shoot through walls, search last known coordinates on lost sight,
 * and return to patrol once leash/search timers expire.
 */
export function selectEnemyBehavior(input: AiDecisionInput): EnemyBehaviorState {
  if (input.isDead) {
    return 'death';
  }
  if (input.isStaggered) {
    return 'take_damage';
  }
  if (input.detectionTelegraphActive) {
    return 'detection';
  }

  const leashRadius = input.detectionRadius * 1.25;
  const inDetection = input.wasAlerted
    ? input.distanceToPlayer <= leashRadius
    : input.distanceToPlayer <= input.detectionRadius;

  if (!inDetection) {
    if (
      input.wasAlerted &&
      input.hasSearchTarget &&
      (input.timeSinceLostSightMs ?? Infinity) <= (input.searchDurationMs ?? 3200)
    ) {
      return 'search';
    }
    return input.isIdleAtWaypoint ? 'idle' : 'patrol';
  }

  if (!input.hasLineOfSight) {
    if (
      input.wasAlerted &&
      input.hasSearchTarget &&
      (input.timeSinceLostSightMs ?? 0) <= (input.searchDurationMs ?? 3200)
    ) {
      return 'search';
    }
    return input.wasAlerted ? 'chase' : input.isIdleAtWaypoint ? 'idle' : 'patrol';
  }

  if (input.distanceToPlayer < input.preferredMinRange) {
    return 'retreat';
  }

  if (input.distanceToPlayer <= input.attackRange) {
    return 'attack';
  }

  return 'chase';
}

/**
 * Computes normalized movement vector toward a target, rotating by ±65 deg
 * temporarily when stuck against a building corner so AI never permanently hangs.
 */
export function computeObstacleSteeredDirection(
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number,
  isStuck: boolean,
  stuckSign: 1 | -1 = 1,
): { vxNorm: number; vyNorm: number } {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist <= 0.0001) {
    return { vxNorm: 0, vyNorm: 0 };
  }

  let angle = Math.atan2(dy, dx);
  if (isStuck) {
    angle += stuckSign * 1.13; // ~65 deg flank offset around wall corners
  }
  return {
    vxNorm: Math.cos(angle),
    vyNorm: Math.sin(angle),
  };
}
