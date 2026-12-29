import type { ColdDef, WarmthDef } from '../sim/types';

/** Cold ground with these fires and springs on it. The cold is the same on every map. */
export const coldWith = (...warmth: readonly WarmthDef[]): ColdDef => ({
  longerPercent: 33,
  thawsTimes: 2,
  warmth,
});
export const fireAt = (x: number, y: number): WarmthDef => ({ kind: 'fire', tile: { x, y } });
export const springAt = (x: number, y: number): WarmthDef => ({ kind: 'spring', tile: { x, y } });
