import type { Triple } from '../../dinos/look';
import { rand } from '../../noise';
import { giantBones } from '../highlands/sights';
import { growthOf } from '../jungle/flora';
import type { Plant } from '../jungle/jungleLayout';
import type { Sight, Site } from '../jungle/sights';

const { PI, cos, sin } = Math;
const STONES = [0x3b3a56, 0x4a4968, 0x33314c] as const;

/** Great crystals, and the bones of a giant. */
export function hollowSights(site: Site): void {
  site.add((x, z) => giantBones(x, z, 0.85), { seed: 3, near: true });
  for (const [i, high] of [2.5, 1.9].entries())
    site.add((x, z) => greatCrystal(x, z, high, site.seed + i), {
      seed: 5 + i,
      from: 0.1,
      near: true,
    });
}

/** A crystal as high as a tree, in a ring of dark stones. */
export function greatCrystal(x: number, z: number, height: number, seed: number): Sight {
  const radius = height / growthOf('crystal').slim;
  const main: Plant = { kind: 'crystal', x, z, height, radius, shade: 1, choice: rand(1, 1, seed) };
  return {
    x,
    z,
    radius: radius * 1.1,
    height,
    shown: true,
    plants: [main],
    build: ({ solid }) => {
      for (let i = 0; i < 11; i++) {
        const turn = (i / 11) * 2 * PI + rand(i, 1, seed) * 0.3;
        const size = 0.12 + rand(i, 2, seed) * 0.17;
        const at: Triple = [cos(turn) * radius * 0.9, size * 0.3, sin(turn) * radius * 0.9];
        solid.rock(at, size, STONES[i % 3] ?? STONES[0], { seed: i, rough: 0.4 });
      }
    },
  };
}
