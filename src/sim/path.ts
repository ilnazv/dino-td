import type { Vec2 } from './types';

export interface PathPoint extends Vec2 {
  /** Direction of travel in radians: 0 is +x, a quarter turn is +y. */
  readonly heading: number;
}

export function pathLength(path: readonly Vec2[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    if (from && to) total += Math.hypot(to.x - from.x, to.y - from.y);
  }
  return total;
}

/**
 * The point `distance` tiles along the path. Below 0 it lies straight back from the start, outside the
 * map. Past the end it stays there.
 */
export function pointAt(path: readonly Vec2[], distance: number): PathPoint {
  let remaining = distance;
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    if (!from || !to) break;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (remaining <= length || i === path.length - 1) {
      const t = length === 0 ? 0 : Math.min(1, remaining / length);
      return { x: from.x + dx * t, y: from.y + dy * t, heading: Math.atan2(dy, dx) };
    }
    remaining -= length;
  }
  throw new Error('A path needs at least two points');
}

export function tileKey(tile: Vec2): string {
  return `${tile.x},${tile.y}`;
}

/** Keys of every tile the path covers. */
export function pathTiles(path: readonly Vec2[]): Set<string> {
  const tiles = new Set<string>();
  const length = pathLength(path);
  for (let distance = 0; distance <= length; distance++) {
    const point = pointAt(path, distance);
    tiles.add(tileKey({ x: Math.round(point.x), y: Math.round(point.y) }));
  }
  return tiles;
}
