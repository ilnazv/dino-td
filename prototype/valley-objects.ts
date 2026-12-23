import { pathTiles } from '../src/sim/path';
import type { MapDef } from '../src/sim/types';
import { type Placed, tilesOf } from './objects';
const few: Placed[] = [['pond', 6, 3], ['log', 1, 4], ['stump', 11, 5], ['rocks', 11, 0], ['mound', 2, 0]];
const some: Placed[] = [...few, ['boulder', 5, 0], ['nest', 7, 7], ['bones', 11, 7], ['bush', 3, 7], ['plant', 10, 4], ['boulder', 3, 4]];
const many: Placed[] = [...some, ['stones', 0, 7], ['bush', 8, 1], ['mound', 13, 5], ['plant', 5, 7], ['snapper', 8, 5], ['log', 8, 8], ['boulder', 0, 0], ['snapper', 5, 3]];
export const amounts = { few, some, many };
/** The tiles they block. Fails if one is on the path, off the map or taken twice. */
export function blockedTiles(map: MapDef, placed: readonly Placed[]): string[] {
  const road = pathTiles(map.path), seen = new Set<string>();
  for (const thing of placed) for (const { x, y } of tilesOf(thing)) {
    const key = `${x},${y}`;
    if (road.has(key) || seen.has(key) || x < 0 || y < 0 || x >= map.width || y >= map.height) throw new Error(`${thing[0]} cannot stand on ${key}`);
    seen.add(key);
  }
  return [...seen];
}
