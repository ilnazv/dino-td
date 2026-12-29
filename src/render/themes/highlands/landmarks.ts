import { poolKit } from '../../geysers';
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
  'creek-bed': {
    things: [],
    plants: [
      ['umbrella', -1, -0.85, 1.6, 0.6],
      ['reeds', 0.95, -0.6, 0.8, 0.3],
      ['reeds', 0.7, -0.95, 0.65, 0.8],
      ['dryGrass', -1.1, 0.5, 0.5, 0.2],
    ],
    extra: once(thinCreek),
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
  'geyser-road': {
    things: [['boulder', 1.15, -0.35, 0.6]],
    plants: [
      ['umbrella', -1, -0.95, 1.6, 0.3],
      ['fern', -1.15, 0.45, 0.45, 0.6],
      ['dryGrass', 0.95, 0.75, 0.5, 0.2],
      ['dryGrass', 0.5, -1.15, 0.45, 0.8],
    ],
    extra: once(blowingGeyser),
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
  'echo-canyon': {
    things: [['boulder', 1.2, 0.45, 0.6]],
    plants: [
      ['umbrella', -1.25, -0.75, 1.5, 0.4],
      ['cycad', 1.2, -0.7, 0.8, 0.2],
      ['dryGrass', -1.15, 0.6, 0.5, 0.5],
      ['dryGrass', 0.15, 0.95, 0.45, 0.8],
    ],
    extra: once(rockArch),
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
  'painted-cliffs': {
    things: [],
    plants: [
      ['umbrella', 1.25, -0.8, 1.5, 0.3],
      ['dryGrass', -1.15, 0.75, 0.5, 0.2],
      ['dryGrass', 1.15, 0.6, 0.45, 0.6],
    ],
    extra: once(paintedPair),
  },
};

/** A thin stream between stones that it left dry, and a rock ledge beside it. */
function thinCreek(): Kit {
  const [sand, dark] = [0xe8bd86, 0xa8603c];
  const kit = new Kit().ball([0.1, 0, 0], 1, sand, [1.2, 0.045, 0.62]);
  const bed = [
    [-1.05, 0.05, 0.16],
    [-0.5, 0.05, -0.08],
    [0.1, 0.05, 0.1],
    [0.7, 0.05, -0.06],
    [1.2, 0.05, 0.08],
  ] as const;
  // Flat on the sand, so that only its upper side shows.
  kit.bend(bed, () => 0.085, colors.teal, 6);
  for (const [i, [x, z, size]] of (
    [
      [-0.7, 0.36, 0.13],
      [-0.2, -0.32, 0.16],
      [0.35, 0.38, 0.18],
      [0.62, 0.3, 0.1],
      [0.95, -0.28, 0.12],
      [-0.85, -0.26, 0.1],
    ] as const
  ).entries())
    kit.rock([x, 0.02, z], size, i % 2 ? 0xc98a62 : dark, { flat: 0.6, seed: i + 1 });
  // The rock is a small one of those that towers stand on.
  for (const [i, color] of [0x9c4a30, 0xc9794a, 0xb0573a].entries())
    kit.box([0.62 - i * 0.05, 0.14, 0.5 - i * 0.04], [-0.1, 0.07 + i * 0.14, -0.8], color);
  return kit.box([0.5, 0.04, 0.4], [-0.1, 0.44, -0.8], 0xdcb862);
}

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
  return layered(
    [0x9c4a30, 0xc9794a, 0xb0573a, 0xd99a62],
    [
      [-0.55, 0.45, 0.4, 2],
      [0.1, 0.05, 0.46, 4],
      [0.5, -0.65, 0.52, 7],
    ],
  );
}

/** Its water stands in the air, as nothing on the map of levels moves. */
function blowingGeyser(): Kit {
  const [water, foam] = [0xa9e6e6, 0xffffff];
  const kit = poolKit().log([0, 0.03, 0], [0, 1.15, 0], 0.1, water, { r2: 0.17, sides: 8 });
  for (const [x, y, z, r] of [
    [0, 1.25, 0, 0.27],
    [0.24, 1.1, 0.08, 0.17],
    [-0.22, 1.12, 0.12, 0.18],
    [0.02, 1.08, 0.26, 0.16],
    [0.36, 0.8, 0.16, 0.08],
    [-0.36, 0.84, 0.16, 0.09],
    [0.2, 0.1, 0.16, 0.12],
    [-0.18, 0.1, 0.18, 0.13],
    [0.02, 0.1, -0.2, 0.12],
  ] as const)
    kit.ball([x, y, z], r, foam);
  return kit;
}

/** Two cliffs in bright bands with a narrow way between them. */
function paintedPair(): Kit {
  return layered(
    [0xc04a26, 0xffb888, 0xf57f46, 0xf3dcb4, 0x8f3420, 0xff9a5c],
    [
      [-0.62, -0.3, 0.55, 8],
      [0.55, 0.2, 0.5, 5],
      [0.62, -0.72, 0.36, 7],
    ],
  );
}

/** Two cliffs that a bridge of rock joins, with a way through below it. */
function rockArch(): Kit {
  const kit = layered(
    [0x9c4a30, 0xd98a56, 0xb0573a, 0xe0a870],
    [
      [-0.66, 0.05, 0.4, 7],
      [0.66, -0.05, 0.36, 7],
    ],
  );
  const over = [
    [-0.75, 0.98, 0.05],
    [-0.35, 1.2, 0.03],
    [0, 1.27, 0],
    [0.35, 1.2, -0.03],
    [0.75, 0.98, -0.05],
  ] as const;
  return kit.bend(over, () => 0.21, 0xb0573a, 7);
}

/** Rocks: how far right and in front, how wide, and of how many layers. */
function layered(
  layers: readonly number[],
  rocks: readonly (readonly [x: number, z: number, reach: number, count: number])[],
): Kit {
  const kit = new Kit();
  for (const [x, z, reach, count] of rocks) {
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
