import { Kit, once } from '../../towers/kit';
import type { Landmark } from '../jungle/landmarks';

/** What stands at the places of the Ashlands' levels, by the level's id. */
export const ashLandmarks: Readonly<Record<string, Landmark>> = {
  'black-snow': {
    things: [],
    plants: [
      ['snowyConifer', -1, -0.3, 1.7, 0.3],
      ['snowdrift', -0.75, 0.7, 0.3, 0.4],
      ['basalt', 0.85, -0.6, 1.2, 0.5],
      ['burntTree', 0.2, -1.05, 1.9, 0.2],
      ['obsidian', 1.15, 0.25, 0.5, 0.7],
      ['greyGrass', 0.5, 1, 0.45, 0.3],
    ],
    extra: once(meltingSnow),
  },
  'burnt-pines': {
    things: [['skeleton', 0.3, 0.7, 0.75, 0.3]],
    plants: [
      ['burntTree', -0.95, -0.35, 2, 0.1],
      ['burntTree', 0.1, -1.05, 2.3, 0.5],
      ['burntTree', 1.05, -0.5, 1.8, 0.9],
      ['ashPine', -0.45, -0.95, 1.7, 0.4],
      ['greyGrass', -1, 0.6, 0.5, 0.2],
      ['greyGrass', 1.2, 0.4, 0.45, 0.7],
    ],
  },
  'first-lava': {
    things: [],
    plants: [
      ['basalt', -1, -0.55, 1.3, 0.2],
      ['basalt', 1.1, -0.4, 1, 0.7],
      ['burntTree', 0.15, -1.1, 1.9, 0.6],
      ['vent', -1.05, 0.45, 0.6, 0.4],
      ['obsidian', 1.15, 0.5, 0.45, 0.3],
    ],
    extra: once(firstCracks),
  },
  'basalt-steps': {
    things: [],
    plants: [
      ['basalt', -0.75, -0.75, 1.6, 0.3],
      ['basalt', 0.35, -1, 1.9, 0.6],
      ['basalt', 1.1, -0.45, 1.3, 0.1],
      ['obsidian', -1.15, 0.3, 0.45, 0.5],
      ['greyGrass', 1.2, 0.5, 0.45, 0.6],
    ],
    extra: once(steps),
  },
  'smoking-field': {
    things: [],
    plants: [
      ['vent', -0.8, -0.35, 1, 0.1],
      ['vent', 0.05, -0.85, 1.2, 0.5],
      ['vent', 0.9, -0.4, 0.9, 0.8],
      ['vent', -0.2, 0.45, 0.6, 0.3],
      ['vent', 0.55, 0.5, 0.7, 0.6],
      ['burntTree', -1.15, -0.95, 1.6, 0.4],
    ],
  },
  'glass-road': {
    things: [],
    plants: [
      ['obsidian', -0.9, -0.4, 1, 0.1],
      ['obsidian', -0.15, -0.8, 1.3, 0.5],
      ['obsidian', 0.7, -0.6, 1.1, 0.8],
      ['obsidian', 1.15, 0.2, 0.7, 0.3],
      ['obsidian', -0.45, 0.45, 0.6, 0.6],
      ['obsidian', 0.4, 0.45, 0.5, 0.2],
    ],
  },
  'two-eruptions': {
    things: [],
    plants: [
      ['burntTree', 0.1, -1.1, 1.9, 0.4],
      ['obsidian', -1.15, 0.45, 0.45, 0.2],
      ['basalt', 1.2, -0.45, 1, 0.6],
      ['greyGrass', 0.2, 0.95, 0.45, 0.5],
    ],
    extra: once(twoCones),
  },
  'ember-night': {
    things: [],
    plants: [
      ['burntTree', -0.95, -0.5, 1.8, 0.1],
      ['burntTree', 0.95, -0.65, 2.1, 0.7],
      ['vent', 0.05, -0.9, 1.1, 0.4],
      ['vent', -0.5, 0.3, 0.7, 0.8],
      ['vent', 0.6, 0.35, 0.8, 0.2],
      ['obsidian', 1.2, 0.4, 0.45, 0.5],
    ],
  },
  'craters-edge': {
    things: [],
    plants: [
      ['basalt', -1.05, -0.45, 1.5, 0.1],
      ['basalt', 1.05, -0.5, 1.2, 0.7],
      ['obsidian', -1.1, 0.5, 0.5, 0.4],
      ['burntTree', 0.1, -1, 1.8, 0.3],
    ],
    extra: once(blueCracks),
  },
  'throne-of-the-tyrant': {
    things: [['skeleton', 0.1, 0.68, 0.85, 0.15]],
    plants: [
      ['basalt', -0.85, -0.35, 1.55, 0.35],
      ['basalt', 0, -0.85, 2.2, 0.1],
      ['basalt', 0.85, -0.35, 1.55, 0.7],
      ['vent', -1.12, 0.5, 0.7, 0.15],
      ['vent', 1.12, 0.5, 0.7, 0.6],
    ],
    extra: once(firstCracks),
  },
};

/** Columns of black rock, each a step higher than the one before. */
function steps(): Kit {
  const kit = new Kit();
  for (const [x, z, high] of [
    [-0.62, 0.42, 0.12],
    [-0.3, 0.52, 0.22],
    [0.02, 0.36, 0.34],
    [0.33, 0.48, 0.48],
    [0.62, 0.3, 0.64],
  ] as const) {
    kit.box([0.29, high, 0.29], [x, high / 2, z], 0x4b4350);
    kit.box([0.31, 0.04, 0.31], [x, high, z], 0x847b86);
  }
  return kit;
}

/** Lava that comes up in a crack between black slabs. */
function firstCracks(): Kit {
  const kit = new Kit();
  for (const [x, z, long] of [
    [-0.42, 0.34, 1.5],
    [-0.14, 0.44, 1.2],
    [0.16, 0.38, 1.4],
    [0.44, 0.48, 1.2],
  ] as const) {
    kit.ball([x, 0.02, z], 0.17, 0xff7d1c, [long, 0.2, 0.7]);
    kit.ball([x, 0.045, z], 0.1, 0xffc53d, [long, 0.2, 0.6]);
    kit.ball([x, 0.06, z - 0.26], 0.17, 0x4b4350, [1.2, 0.6, 0.7]);
    kit.ball([x + 0.05, 0.05, z + 0.24], 0.14, 0x39333f, [1.3, 0.6, 0.7]);
  }
  return kit;
}

/** Two small mountains of fire side by side: one throws up lava, and the other only smokes. */
function twoCones(): Kit {
  const kit = new Kit();
  for (const [x, z, reach, high] of [
    [-0.45, -0.1, 0.62, 0.95],
    [0.55, 0.2, 0.48, 0.66],
  ] as const) {
    kit.log([x, 0, z], [x, high, z], reach, 0x4b4350, { r2: reach * 0.36, sides: 9 });
    kit.log([x, high, z], [x, high + 0.03, z], reach * 0.36, 0x39333f, {
      sides: 9,
      cap: x < 0 ? 0xffc53d : 0x5a3038,
    });
  }
  // Down the side that a player sees.
  for (const [i, y] of [0.8, 0.58, 0.36, 0.14].entries())
    kit.ball([-0.4 + i * 0.03, y, 0.18 + i * 0.13], 0.09 + i * 0.012, 0xff7d1c, [0.9, 1.1, 0.7]);
  for (const [x, y, size] of [
    [-0.45, 1.1, 0.13],
    [-0.58, 1.28, 0.09],
    [-0.33, 1.34, 0.08],
    [-0.47, 1.5, 0.06],
  ] as const)
    kit.ball([x, y, -0.1], size, y > 1.2 ? 0xff7d1c : 0xffc53d);
  for (const [i, size] of [0.13, 0.17, 0.2].entries())
    kit.ball([0.55 + i * 0.07, 0.8 + i * 0.22, 0.2], size, 0x9a929c);
  return kit;
}

/** Black slabs at the edge, and blue light between them. */
function blueCracks(): Kit {
  const kit = new Kit();
  for (const [x, z, long] of [
    [-0.45, 0.2, 1.5],
    [-0.05, 0.36, 1.7],
    [0.4, 0.22, 1.5],
  ] as const) {
    kit.ball([x, 0.03, z], 0.2, 0x2f86b8, [long, 0.25, 0.8]);
    kit.ball([x, 0.06, z], 0.13, 0xc4f6ff, [long, 0.25, 0.6]);
    kit.ball([x, 0.09, z - 0.32], 0.22, 0x4b4350, [1.2, 0.9, 0.7]);
    kit.ball([x + 0.05, 0.06, z + 0.28], 0.16, 0x39333f, [1.3, 0.6, 0.7]);
  }
  return kit;
}

/** The last snow on black stones, with a crack beside it that glows. */
function meltingSnow(): Kit {
  const kit = new Kit()
    .ball([0, 0.12, 0], 0.32, 0x4b4350, [1.2, 0.7, 1])
    .ball([0.36, 0.08, 0.2], 0.22, 0x39333f, [1.1, 0.7, 1])
    .ball([-0.04, 0.27, -0.02], 0.26, 0xf6fbff, [1.2, 0.35, 0.95])
    .ball([-0.36, 0.03, 0.22], 0.28, 0xe4eef8, [1.2, 0.25, 0.9]);
  for (const [x, z, size] of [
    [0.5, 0.52, 0.09],
    [0.36, 0.62, 0.11],
    [0.2, 0.66, 0.1],
    [0.05, 0.74, 0.08],
  ] as const)
    kit.ball([x, 0.01, z], size, 0xff7d1c, [1.3, 0.2, 0.7]);
  return kit;
}
