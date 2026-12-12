export const PLAYER_MOVE_SPEED = 240;

export interface MovementVector {
  x: number;
  y: number;
  isMoving: boolean;
}

/**
 * Pure normalized directional vector calculation for 8-way movement.
 * Guarantees diagonal speed matches orthogonal speed.
 */
export function computeNormalizedMovementVector(
  up: boolean,
  down: boolean,
  left: boolean,
  right: boolean,
): MovementVector {
  const rawX = (right ? 1 : 0) - (left ? 1 : 0);
  const rawY = (down ? 1 : 0) - (up ? 1 : 0);

  if (rawX === 0 && rawY === 0) {
    return { x: 0, y: 0, isMoving: false };
  }

  if (rawX !== 0 && rawY !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    return { x: rawX * invSqrt2, y: rawY * invSqrt2, isMoving: true };
  }

  return { x: rawX, y: rawY, isMoving: true };
}
