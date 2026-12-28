import type { LedgesDef, Vec2 } from '../sim/types';

/** Rock ledges on these tiles. They are the same on every map. */
export const ledgesOn = (...tiles: readonly Vec2[]): LedgesDef => ({
  tiles,
  furtherPercent: 30,
  dearerPercent: 50,
});
