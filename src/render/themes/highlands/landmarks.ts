import { colors, Kit, once } from '../../towers/kit';
import type { Landmark } from '../jungle/landmarks';

/** What stands at the places of the highlands' levels, by the level's id. */
export const highlandLandmarks: Readonly<Record<string, Landmark>> = {
  'where-the-grass-dries': {
    things: [],
    plants: [
      ['broad', -1.05, 0.2, 1.7, 0.4],
      ['fern', -0.75, 1, 0.4, 0.3],
      ['flowers', -0.2, 1.05, 0.4, 0.6],
      ['umbrella', 0.75, -1, 1.8, 0.2],
      ['dryGrass', 1.2, -0.1, 0.55, 0.5],
      ['dryGrass', 0.55, 0.4, 0.45, 0.9],
    ],
    extra: once(lastPuddle),
  },
  'red-steps': {
    things: [['boulder', 1.25, 0.55, 0.6]],
    plants: [
      ['umbrella', -1.1, -0.75, 1.7, 0.6],
      ['dryGrass', -1.1, 0.6, 0.5, 0.2],
      ['dryGrass', 0.3, 1.15, 0.5, 0.7],
      ['dryGrass', 1.3, -0.5, 0.45, 0.4],
    ],
    extra: once(steps),
  },
  'the-long-ledge': {
    things: [
      ['mound', -0.3, 0.55, 0.75],
      ['mound', 0.75, 0.35, 0.6],
    ],
    plants: [
      ['redRock', -1, -0.55, 0.8, 0.1],
      ['redRock', -0.35, -0.75, 0.95, 0.5],
      ['redRock', 0.35, -0.8, 0.85, 0.9],
      ['umbrella', 1.1, -0.75, 1.7, 0.3],
      ['dryGrass', -1.1, 0.5, 0.5, 0.6],
    ],
  },
  'bone-valley': {
    things: [
      ['skeleton', 0, 0.05, 1.5, 0.3],
      ['boulder', 1.15, -0.5, 0.6],
    ],
    plants: [
      ['umbrella', -0.95, -0.85, 1.9, 0.5],
      ['dryGrass', -1.1, 0.4, 0.5, 0.3],
      ['dryGrass', 0.5, 1, 0.45, 0.7],
      ['redRock', 0.9, 0.5, 0.45, 0.4],
    ],
  },
  'first-frost': {
    things: [['boulder', 0.05, 0.1, 0.8]],
    plants: [
      ['snowyConifer', -0.75, -0.6, 1.7, 0.2],
      ['snowyConifer', 0.75, -0.75, 1.4, 0.6],
      ['conifer', -1.2, 0.2, 1.1, 0.4],
      ['snowdrift', -0.55, 0.75, 0.3, 0.3],
      ['snowdrift', 0.95, 0.4, 0.35, 0.8],
      ['dryGrass', 0.35, 1.05, 0.45, 0.5],
    ],
  },
  'thunder-mesa': {
    things: [],
    plants: [
      ['conifer', -1.2, 0.35, 1.5, 0.3],
      ['conifer', -0.95, 0.85, 1.1, 0.7],
      ['conifer', 1.25, -0.2, 1.3, 0.5],
      ['dryGrass', 0.6, 1.05, 0.45, 0.4],
    ],
    extra: once(snowyMesa),
  },
};

/** A mesa with snow on it, and slabs that have fallen from its edge. */
function snowyMesa(): Kit {
  const layers = [0x9c4a30, 0xc9794a, 0xb0573a, 0xd99a62, 0xa4583a];
  const kit = new Kit();
  for (const [x, z, reach, count] of [
    [0.05, -0.25, 0.85, 7],
    [0.75, 0.5, 0.26, 2],
    [-0.35, 0.8, 0.2, 1],
  ] as const) {
    const high = 0.17;
    for (let i = 0; i < count; i++) {
      const r = reach * (1.05 - 0.025 * i + (i % 2 ? 0.05 : 0));
      const color = layers[i % layers.length] ?? 0xb0573a;
      kit.log([x, high * i, z], [x, high * (i + 1), z], r, color, { sides: 9, cap: color });
    }
    const top = high * count;
    kit.log([x, top, z], [x, top + 0.05, z], reach * 0.86, 0xf2f6fa, { sides: 9, cap: 0xffffff });
  }
  return kit;
}

/** Rocks in layers, each higher than the one before it, like stairs for a giant. */
function steps(): Kit {
  const layers = [0x9c4a30, 0xc9794a, 0xb0573a, 0xd99a62];
  const kit = new Kit();
  for (const [x, z, reach, count] of [
    [-0.55, 0.45, 0.4, 2],
    [0.1, 0.05, 0.46, 4],
    [0.5, -0.65, 0.52, 7],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const r = reach * (1.04 - 0.02 * i + (i % 2 ? 0.05 : 0));
      const color = layers[i % layers.length] ?? 0xb0573a;
      const [low, high] = [0.16 * i, 0.16 * (i + 1)];
      kit.log([x, low, z], [x, high, z], r, color, {
        sides: 8,
        cap: i === count - 1 ? 0xe0bd6a : color,
      });
    }
  }
  return kit;
}

/** What is left of a pond: a little water in a wide ring of cracked mud. */
function lastPuddle(): Kit {
  const [mud, dry] = [0xc98a5a, 0xe0a874];
  const kit = new Kit()
    .ball([0, 0, 0], 0.78, dry, [1.15, 0.05, 0.9])
    .ball([0, 0.012, 0], 0.62, mud, [1.15, 0.05, 0.9])
    .ball([0.06, 0.032, 0.03], 0.44, colors.teal, [1.15, 0.05, 0.85]);
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * 2 * Math.PI;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    kit.log([x * 0.56, 0.03, z * 0.44], [x * 0.86, 0.035, z * 0.68], 0.018, 0x8a5434);
  }
  return kit;
}
