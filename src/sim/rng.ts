export type Rng = () => number;

/** Where a sequence of random numbers has got to. Plain data, so that a game can be copied. */
export interface RngState {
  state: number;
}

export function seedRng(seed: number): RngState {
  return { state: seed >>> 0 };
}

/** The next number in [0, 1), using mulberry32. The same seed gives the same sequence. */
export function nextRandom(rng: RngState): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A generator that keeps its own state, for chance outside the world. */
export function createRng(seed: number): Rng {
  const rng = seedRng(seed);
  return () => nextRandom(rng);
}
