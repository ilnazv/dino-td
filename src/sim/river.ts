import { lengthOf } from './path';
import type { MapDef, Vec2 } from './types';

/**
 * Whether a spot is in a map's river. Where the road goes through it is a ford, which washes off dinos what sticks to
 * them. No tower stands on a tile whose middle is in the water.
 */
export function inRiver({ river }: MapDef, { x, y }: Vec2): boolean {
  if (!river) return false;
  return river.line.some((to, i) => {
    const from = river.line[i - 1];
    if (!from) return false;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const along = ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy);
    const share = Math.min(1, Math.max(0, along));
    return lengthOf(x - from.x - share * dx, y - from.y - share * dy) < river.width / 2;
  });
}
