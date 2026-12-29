import type { LedgesDef, MapDef, Vec2 } from './types';

/** The rocks of a map if one of them is on this tile. */
export function ledgeAt({ ledges }: MapDef, { x, y }: Vec2): LedgesDef | undefined {
  return ledges?.tiles.some((tile) => tile.x === x && tile.y === y) ? ledges : undefined;
}
