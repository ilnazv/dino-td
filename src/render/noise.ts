/** A random number in [0, 1) that is always the same for these three whole numbers. */
export function rand(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Random values that change smoothly from place to place, about one bump to a unit. */
export function noise(x: number, y: number, seed: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const across = smooth(0, 1, x - left);
  const down = smooth(0, 1, y - top);
  const upper = mix(rand(left, top, seed), rand(left + 1, top, seed), across);
  const lower = mix(rand(left, top + 1, seed), rand(left + 1, top + 1, seed), across);
  return mix(upper, lower, down);
}

/** Noise with finer noise on top, for shapes that look grown and not made. */
export function patches(x: number, y: number, seed: number): number {
  return (
    noise(x, y, seed) * 0.55 +
    noise(x * 2.1, y * 2.1, seed + 1) * 0.3 +
    noise(x * 4.3, y * 4.3, seed + 2) * 0.15
  );
}

/** Goes smoothly from 0 at `from` to 1 at `to`, which may be the lower one. */
export function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function mix(a: number, b: number, share: number): number {
  return a + (b - a) * share;
}
