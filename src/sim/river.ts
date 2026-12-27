import { lengthOf } from './path';
import type { MapDef, Vec2 } from './types';

/**
 * Whether a spot is in a map's river while it stays within its banks. Where the road goes through it is a ford. No tower
 * stands on a tile whose middle is in the water. In a game ask `inWater`, as the river can rise.
 */
export function inRiver(map: MapDef, spot: Vec2): boolean {
  return tilesFromRiver(map, spot) < 0;
}

/** Tiles between a spot and the edge of the water. Negative in the river, and Infinity on a map without one. */
export function tilesFromRiver({ river }: Pick<MapDef, 'river'>, { x, y }: Vec2): number {
  if (!river) return Number.POSITIVE_INFINITY;
  let least = Number.POSITIVE_INFINITY;
  for (const line of [river.line, river.arm ?? []]) {
    for (const [i, to] of line.entries()) {
      const from = line[i - 1];
      if (!from) continue;
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      const along = ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy);
      const share = Math.min(1, Math.max(0, along));
      least = Math.min(least, lengthOf(x - from.x - share * dx, y - from.y - share * dy));
    }
  }
  return least - river.width / 2;
}
