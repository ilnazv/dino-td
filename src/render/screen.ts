import { Vector3 } from 'three';
import type { Vec2 } from '../sim/types';

/** How much shorter ground looks from top to bottom, seen from the game's camera. */
const FLATTENED = 1 / Math.sqrt(3);
/** How tall something 1 high looks. */
export const RISE = Math.sqrt(2 / 3);

/** The spot on the ground that shows `x` tiles right of and `y` above the middle of the screen. */
export function groundAt({ x, y }: Vec2): Vector3 {
  const back = y / FLATTENED;
  return new Vector3((x - back) * Math.SQRT1_2, 0, (-x - back) * Math.SQRT1_2);
}

/** The opposite: where on the screen a spot on the ground shows. */
export function onScreen(x: number, z: number): Vec2 {
  return { x: (x - z) * Math.SQRT1_2, y: -(x + z) * Math.SQRT1_2 * FLATTENED };
}
