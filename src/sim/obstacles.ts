import type { MapDef, PlacedObstacle, Vec2 } from './types';

/** The object standing on this tile, if any. */
export function obstacleAt({ obstacles }: MapDef, { x, y }: Vec2): PlacedObstacle | undefined {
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
