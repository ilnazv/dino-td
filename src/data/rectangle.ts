import type { Vec2 } from '../sim/types';

/** The tiles of a rectangle, from one corner to the other. */
export const rectangle = (from: Vec2, to: Vec2): readonly Vec2[] =>
  Array.from({ length: (to.x - from.x + 1) * (to.y - from.y + 1) }, (_, i) => ({
    x: from.x + (i % (to.x - from.x + 1)),
    y: from.y + Math.floor(i / (to.x - from.x + 1)),
  }));
