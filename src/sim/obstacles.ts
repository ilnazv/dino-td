import type { ObstacleDef, PlacedObstacle, Vec2 } from './types';
import type { WorldView } from './worldView';

/** Waves of work that it takes to clear a whole object: one for each of its tiles. */
export function wavesToClear({ width, depth }: ObstacleDef): number {
  return width * depth;
}

/** Whether a crew that is sent now can still do any work, as only waves that start from now on count. */
export function isTimeToClear({ wave, level }: Pick<WorldView, 'wave' | 'level'>): boolean {
  return wave < level.waves.length;
}

/** The object standing on this tile, if any. A map has those at the start, and a world those still there. */
export function obstacleAt<T extends PlacedObstacle>(
  { obstacles }: { readonly obstacles?: readonly T[] },
  { x, y }: Vec2,
): T | undefined {
  return obstacles?.find(
    ({ def, tile }) =>
      x >= tile.x && y >= tile.y && x < tile.x + def.width && y < tile.y + def.depth,
  );
}

/** All tiles an object stands on. */
export function tilesOf({ def, tile }: PlacedObstacle): Vec2[] {
  return Array.from({ length: def.width * def.depth }, (_, i) => ({
    x: tile.x + (i % def.width),
    y: tile.y + Math.floor(i / def.width),
  }));
}
