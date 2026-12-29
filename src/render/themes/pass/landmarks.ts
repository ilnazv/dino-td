import { Matrix4 } from 'three';
import { Kit, once } from '../../towers/kit';
import type { Landmark } from '../jungle/landmarks';
import { flame } from '../jungle/rubble';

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
  'white-creek': {
    things: [],
    plants: [
      ['snowyConifer', -0.9, -0.95, 1.8, 0.6],
      ['snowyConifer', 0.35, -1.25, 1.5, 0.1],
      ['snowyRock', -1.2, 0.25, 0.45, 0.3],
      ['iceSpikes', 1.1, 0.7, 0.5, 0.4],
      ['snowdrift', -0.35, 1.1, 0.25, 0.7],
    ],
    extra: once(creekFire),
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

/** A fire in a ring of stones on bare earth, beside a frozen creek. */
function creekFire(): Kit {
  const kit = new Kit()
    // The creek, with a paler edge.
    .ball([0.75, -0.02, 0.1], 0.5, 0xeef7fc, [0.62, 0.12, 2.1])
    .ball([0.75, 0, 0.1], 0.44, 0x9fd2ea, [0.6, 0.15, 2.1])
    .ball([-0.35, -0.01, 0.1], 0.55, 0xb07050, [1, 0.12, 0.9]);
  kit.join(
    new Kit().around(7, (stones, i) =>
      stones.ball([0.3, 0.06, 0], 0.095, i % 2 ? 0x8f8c9c : 0xaaa8b6, [1, 0.8, 1]),
    ),
    new Matrix4().makeTranslation(-0.35, 0, 0.1),
  );
  kit
    .log([-0.53, 0.07, 0.02], [-0.17, 0.12, 0.18], 0.045, 0x6b4a34)
    .log([-0.45, 0.07, 0.28], [-0.25, 0.12, -0.08], 0.045, 0x5a3c2a);
  flame(kit, [-0.35, 0.08, 0.1], 0.5);
  return kit;
}
