import { Kit, once } from '../../towers/kit';
import type { Landmark } from '../jungle/landmarks';

/** What stands at the places of the pass's levels, by the level's id. */
export const passLandmarks: Readonly<Record<string, Landmark>> = {
  'snow-line': {
    things: [],
    plants: [
      ['umbrella', -1.05, 0.1, 1.6, 0.4],
      ['dryGrass', -0.7, 0.95, 0.5, 0.3],
      ['redRock', -0.15, -1, 0.6, 0.6],
      ['snowyConifer', 0.8, -0.9, 1.9, 0.2],
      ['snowdrift', 0.65, 0.75, 0.28, 0.5],
      ['snowyRock', 1.25, -0.1, 0.5, 0.8],
    ],
    extra: once(firstHeaps),
  },
};

/** A pile of flat stones that marks the way, with the first snow on it and beside it. */
function firstHeaps(): Kit {
  const kit = new Kit();
  const stones = [
    [0.36, 0xa4583a],
    [0.29, 0xd08a58],
    [0.23, 0xb5663e],
    [0.16, 0xc97c50],
  ] as const;
  stones.forEach(([radius, color], i) => {
    const aside = i % 2 ? 0.03 : -0.02;
    kit.ball([aside, 0.1 + i * 0.17, aside], radius, color, [1, 0.32, 0.9]);
  });
  return kit
    .ball([0, 0.72, 0], 0.16, 0xf6fbff, [1, 0.45, 0.9])
    .ball([0.34, 0.02, 0.2], 0.34, 0xf6fbff, [1.2, 0.3, 0.9])
    .ball([0.1, 0.02, 0.42], 0.24, 0xe4eef8, [1.2, 0.3, 0.9]);
}
