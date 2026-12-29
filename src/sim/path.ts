import type { MapDef, Vec2 } from './types';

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

/** A straight part of a path. */
interface Segment {
  readonly from: Vec2;
  readonly dx: number;
  readonly dy: number;
  readonly length: number;
  readonly heading: number;
}

const segments = new WeakMap<readonly Vec2[], readonly Segment[]>();

/** Worked out once for each path, as every dino is looked up on it several times in every step. */
function segmentsOf(path: readonly Vec2[]): readonly Segment[] {
  const known = segments.get(path);
  if (known) return known;
  const worked = path.slice(1).map((to, i): Segment => {
    const from = path[i] ?? to;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    return { from, dx, dy, length: Math.hypot(dx, dy), heading: Math.atan2(dy, dx) };
  });
  segments.set(path, worked);
  return worked;
}

/**
 * The point `distance` tiles along the path. Below 0 it lies straight back from the start, outside the
 * map. Past the end it stays there.
 */
export function pointAt(path: readonly Vec2[], distance: number): PathPoint {
  const parts = segmentsOf(path);
  let remaining = distance;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) break;
    const { from, dx, dy, length, heading } = part;
    if (remaining <= length || i === parts.length - 1) {
      const t = length === 0 ? 0 : Math.min(1, remaining / length);
      return { x: from.x + dx * t, y: from.y + dy * t, heading };
    }
    remaining -= length;
  }
  throw new Error('A path needs at least two points');
}

/** How long this vector is. Much faster than `Math.hypot`, which guards against huge numbers. */
export function lengthOf(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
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

/** How far along the road the point of it is that lies nearest to a spot, in tiles. */
export function alongRoad({ path }: Pick<MapDef, 'path'>, { x, y }: Vec2): number {
  let [best, nearest] = [0, Number.POSITIVE_INFINITY];
  for (let along = 0; along <= pathLength(path); along += 0.25) {
    const point = pointAt(path, along);
    const away = lengthOf(point.x - x, point.y - y);
    if (away < nearest) [best, nearest] = [along, away];
  }
  return best;
}
