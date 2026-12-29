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
  'warm-springs': {
    things: [],
    plants: [
      ['snowyConifer', -1.15, -0.75, 1.7, 0.3],
      ['snowyConifer', 0.95, -1.1, 1.9, 0.8],
      ['snowyRock', 1.3, 0.35, 0.45, 0.6],
      ['redRock', -1.2, 0.55, 0.35, 0.2],
      ['snowdrift', 0.9, 0.95, 0.26, 0.4],
    ],
    extra: once(twoSprings),
  },
  'the-ice-bridge': {
    things: [],
    plants: [
      ['snowyConifer', -1.05, -0.95, 1.6, 0.5],
      ['iceSpikes', 0.95, -0.95, 0.9, 0.2],
      ['iceSpikes', -1.2, 0.55, 0.55, 0.7],
      ['snowyRock', 1.25, 0.55, 0.45, 0.1],
      ['snowdrift', -0.5, 1.15, 0.24, 0.5],
    ],
    extra: once(icyRoad),
  },
  'avalanche-gap': {
    things: [
      ['snow-heap', -0.35, 0.35, 1.1],
      ['snow-heap', 0.5, 0.55, 0.8],
    ],
    plants: [
      ['snowyRock', -1.1, -0.6, 1, 0.3],
      ['snowyRock', 1.05, -0.65, 1.1, 0.7],
      ['iceSpikes', 0.1, -0.9, 0.8, 0.5],
      ['snowdrift', 1.2, 0.4, 0.28, 0.2],
    ],
  },
  'blue-cave': {
    things: [],
    plants: [
      ['iceSpikes', -1.2, 0.1, 0.9, 0.3],
      ['iceSpikes', 1.2, -0.2, 1.1, 0.7],
      ['snowyRock', -0.95, 0.85, 0.4, 0.2],
      ['snowdrift', 1.1, 0.8, 0.26, 0.5],
    ],
    extra: once(iceCave),
  },
  'grey-snow': {
    things: [
      ['fire-pit', 0.55, 0.5, 0.75],
      ['tent', -0.4, 0, 0.85],
    ],
    plants: [
      ['burntTree', 1, -0.75, 1.5, 0.3],
      ['burntTree', -1.2, -0.7, 1.3, 0.7],
      ['snowyRock', -1.1, 0.75, 0.45, 0.4],
      ['greyGrass', 1.2, 0.2, 0.4, 0.5],
    ],
    extra: once(greyHeaps),
  },
  'winterclaws-peak': {
    things: [],
    plants: [
      ['iceSpikes', -1.2, 0.35, 0.9, 0.2],
      ['iceSpikes', 1.15, 0.4, 0.7, 0.8],
      ['snowyRock', -1.05, -0.6, 0.6, 0.4],
      ['snowdrift', 0.6, 0.95, 0.26, 0.6],
    ],
    extra: once(clawedPeak),
  },
  'lost-camp': {
    things: [
      ['fire-pit', 0.45, 0.45, 0.8],
      ['sled', -0.55, 0.3, 0.75],
      ['tent', -0.1, -0.65, 0.75],
    ],
    plants: [
      ['snowyConifer', -1.25, -0.7, 1.5, 0.2],
      ['snowyRock', 1.25, -0.3, 0.5, 0.4],
      ['snowdrift', 1.05, 0.95, 0.26, 0.3],
    ],
  },
  'whistling-pines': {
    things: [
      ['log', 0.35, 0.55, 0.75],
      ['stump', -0.65, 0.6, 0.75],
    ],
    plants: [
      ['snowyConifer', -1.15, -0.35, 2, 0.2],
      ['snowyConifer', -0.5, -1, 2.4, 0.7],
      ['snowyConifer', 0.35, -1.15, 1.9, 0.4],
      ['snowyConifer', 1.1, -0.6, 2.2, 0.9],
      ['sapling', 1.25, 0.35, 0.5, 0.3],
      ['snowdrift', -1.2, 0.8, 0.22, 0.6],
    ],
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

/** Two hot springs side by side, on earth that they keep free of snow. */
function twoSprings(): Kit {
  const kit = new Kit().ball([0, -0.01, 0], 1, 0xb07050, [1.15, 0.05, 0.85]);
  for (const [x, z, size] of [
    [-0.35, 0.05, 0.55],
    [0.5, -0.2, 0.36],
  ] as const) {
    // From the rim of pale stone to the deep water in the middle.
    for (const [i, [share, color]] of (
      [
        [1, 0xe8d3a8],
        [0.84, 0xee9a3c],
        [0.7, 0xf6d860],
        [0.56, 0x6ccf9a],
        [0.4, 0x2f9fc0],
      ] as const
    ).entries())
      kit.ball([x, 0.03 + i * 0.012, z], size * share, color, [1, 0.09, 0.85]);
  }
  return kit;
}

/** A piece of road that ends in ice and goes on behind it. */
function icyRoad(): Kit {
  const kit = new Kit()
    .ball([0, -0.01, 0], 1, 0x9a7468, [1.25, 0.04, 0.34])
    .ball([0, 0, 0], 0.72, 0xeef7fc, [0.95, 0.07, 1.05])
    .ball([0, 0.012, 0], 0.62, 0x9fd2ea, [0.95, 0.08, 1.05]);
  // Cracks, and floes that have been pushed up at the edge.
  kit
    .log([-0.38, 0.065, -0.2], [0.1, 0.068, 0.05], 0.012, 0xf6fbff)
    .log([0.1, 0.068, 0.05], [0.42, 0.06, -0.12], 0.012, 0xf6fbff)
    .log([0.1, 0.068, 0.05], [0.02, 0.06, 0.42], 0.012, 0xf6fbff);
  for (const [x, z, turn] of [
    [-0.6, -0.42, 0.5],
    [0.62, 0.4, 2.2],
    [-0.45, 0.6, 4],
  ] as const)
    kit.box([0.3, 0.06, 0.22], [x, 0.1, z], 0xc6e9f7, [0.35, turn, 0.2]);
  return kit;
}

/** A mound of blue ice with a dark way in, which faces the front. */
function iceCave(): Kit {
  const kit = new Kit().ball([0, -0.01, 0.45], 0.7, 0xb4dcf0, [1.1, 0.06, 0.8]);
  // From the snow on the outside to the dark in the middle, each ring a little further to the front.
  for (const [x, y, z, size, color] of [
    [0, 0.1, -0.35, 1, 0x5fb0de],
    [0.05, 0.62, -0.42, 0.72, 0xf6fbff],
    [0, 0.08, 0.02, 0.72, 0x8fd0ee],
    [0, 0.06, 0.16, 0.62, 0x3f92cc],
    [0, 0.04, 0.3, 0.5, 0x14365e],
  ] as const)
    kit.ball([x, y, z], size, color, [1, 1.05, 0.7]);
  for (const [x, y, long] of [
    [-0.34, 0.62, 0.24],
    [-0.12, 0.76, 0.34],
    [0.12, 0.76, 0.26],
    [0.34, 0.62, 0.3],
  ] as const)
    kit.log([x, y, 0.56], [x, y - long, 0.6], 0.04, 0xe2f4fd);
  return kit;
}

/** Heaps of snow with ash on them. */
function greyHeaps(): Kit {
  return new Kit()
    .ball([-0.45, 0, 0.75], 0.3, 0xb9bdc8, [1.3, 0.35, 0.9])
    .ball([0.1, 0, -0.75], 0.36, 0xa6a9b4, [1.4, 0.35, 0.9])
    .ball([0.05, 0, 0.95], 0.2, 0xd2d5dc, [1.2, 0.3, 0.9]);
}

/** A steep peak under snow, with three deep scratches of ice down its front. */
function clawedPeak(): Kit {
  const kit = new Kit().join(
    new Kit().lathe(
      [
        [1.05, 0],
        [0.78, 0.5],
        [0.5, 1.1],
        [0.24, 1.7],
        [0, 2.1],
      ],
      (t) => (t > 0.45 ? 0xf6fbff : 0x8a7580),
      9,
    ),
    new Matrix4().makeTranslation(0, 0, -0.25),
  );
  for (const x of [-0.24, 0, 0.24])
    kit.log([x * 0.55, 1.45, 0.16], [x * 1.3, 0.55, 0.6], 0.045, 0x4fb4dc);
  return kit;
}
