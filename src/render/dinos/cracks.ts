import { rand } from '../noise';
import type { Sculpt, Tube } from './sculpt';

/** Glowing cracks that run zigzag along a part, each brighter than the one before, in turn. `seed` places them. */
export function cracks(
  to: Sculpt | ((t: number) => Sculpt),
  tube: Tube,
  colors: readonly [number, ...number[]],
  { count, seed, width = 0.03 }: { count: number; seed: number; width?: number },
): void {
  for (let i = 0; i < count; i++) {
    let t = 0.08 + 0.84 * rand(i, 1, seed);
    let angle = 4 * (rand(i, 2, seed) - 0.5);
    for (let k = 0; k < 3; k++) {
      const nextT = Math.min(0.97, t + 0.05 + 0.05 * rand(i, k, seed + 1));
      const nextAngle = angle + 0.9 * (rand(i, k, seed + 2) - 0.5);
      const [from, until] = [tube.at(t, angle, 0.004), tube.at(nextT, nextAngle, 0.004)];
      const across = tube.out(t, angle).cross(until.clone().sub(from));
      const [color, tip] = [i, i + 1].map((n) => colors[n % colors.length] ?? colors[0]);
      const part = typeof to === 'function' ? to(t) : to;
      part.leaf(from, until, across, width * (1 - 0.22 * k), color ?? colors[0], tip, 0.3, 0.4);
      [t, angle] = [nextT, nextAngle];
    }
  }
}
