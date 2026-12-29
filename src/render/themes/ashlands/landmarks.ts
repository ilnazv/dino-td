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
