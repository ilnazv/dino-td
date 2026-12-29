import { Color, Group, Matrix4, type Mesh, Vector3 } from 'three';
import { Blocks } from '../../blocks';
import { colors, Kit, once } from '../../towers/kit';
import { frogKit } from '../../towers/poisonFrogs';
import { ashLandmarks } from '../ashlands/landmarks';
import { highlandLandmarks } from '../highlands/landmarks';
import { hollowLandmarks } from '../hollow/landmarks';
import { passLandmarks } from '../pass/landmarks';
import { growthOf, type PlantKind } from './flora';
import { hut } from './huts';
import { createJungleObstacle } from './obstacles';
import { plantShape } from './plants';
import { totem } from './totem';
import { storehouse, torch } from './villageThings';

/** An object of the levels: its id, tiles from the middle, size and turn in radians. */
type Thing = readonly [id: string, x: number, z: number, scale: number, turn?: number];
/** A plant: tiles from the middle, height, which of its shapes from 0 to 1, and brightness. */
type Growing = readonly [
  kind: PlantKind,
  x: number,
  z: number,
  height: number,
  choice: number,
  shade?: number,
];

export interface Landmark {
  readonly things: readonly Thing[];
  readonly plants: readonly Growing[];
  readonly extra?: () => Mesh;
}

/** Where the camera looks from, for what has a face. */
const TO_FRONT = Math.PI / 4;

/** What stands at each level's place, by the level's id. Others have an empty clearing. */
const landmarks: Readonly<Record<string, Landmark>> = {
  ...highlandLandmarks,
  ...passLandmarks,
  ...ashLandmarks,
  ...hollowLandmarks,
  valley: {
    things: [
      ['pond', 0.1, 0.1, 0.8],
      ['boulder', 1.05, -0.35, 0.8],
    ],
    plants: [
      ['palm', -0.75, -0.75, 2, 0.1],
      ['palm', -0.2, -1.2, 1.5, 0.5],
      ['flowers', -0.95, 0.65, 0.45, 0.2],
      ['fern', 1.1, 0.35, 0.4, 0.8],
      ['shrub', -1.25, 0, 0.6, 0.4],
    ],
  },
  horseshoe: {
    things: [['stones', 0, 0, 1]],
    plants: [
      ['blossom', -0.9, -0.95, 1.9, 0.2],
      ['golden', 0.25, -1.45, 1.6, 0.6],
      // In the shape of the level's road.
      ...Array.from({ length: 7 }, (_, i): Growing => {
        const turn = -0.75 + i * 0.5;
        return ['flowers', Math.cos(turn) * 1.15, Math.sin(turn) * 1.15, 0.42, (i % 3) / 3];
      }),
    ],
  },
  switchback: {
    things: [
      ['rocks', -0.35, -0.35, 1.05],
      ['log', 0.35, 0.85, 0.75],
      ['stump', 1.15, 0.1, 0.8],
      ['boulder', -1.2, 0.6, 0.6],
    ],
    plants: [
      ['tall', -1.1, -1, 2.3, 0.1],
      ['tall', 0.4, -1.3, 1.9, 0.5],
      ['fern', 1.1, 0.75, 0.4, 0.8],
    ],
  },
  stampede: {
    things: [
      ['mound', 1.15, -0.75, 0.8],
      ['boulder', -1.2, 0.55, 0.65],
    ],
    plants: [
      ['palm', -1.05, -0.95, 1.8, 0.1],
      ['golden', 0.1, -1.4, 1.6, 0.6],
      ['fern', 1.3, 0.15, 0.4, 0.8],
      ['shrub', -1.35, -0.1, 0.5, 0.4],
    ],
    extra: once(stakesAndSkull),
  },
  waterhole: {
    things: [
      ['pond', 0.05, 0, 1.05],
      ['boulder', -1.25, 0.35, 0.6],
    ],
    plants: [
      ['palm', -0.95, -0.95, 1.9, 0.1],
      ['bigLeaf', 0.35, -1.35, 0.8, 0.5],
      ['flowers', 1.35, 0.1, 0.4, 0.3],
      ['fern', -0.85, 1.05, 0.4, 0.8],
    ],
    extra: once(frogAndReeds),
  },
  narrows: {
    things: [['boulder', 1.15, 0.75, 0.55]],
    plants: [
      ['golden', -1.05, -0.95, 1.7, 0.6],
      ['tall', 0.15, -1.45, 2.1, 0.1],
      ['fern', -1.2, 0.6, 0.4, 0.8],
      ['shrub', 1.35, -0.35, 0.5, 0.4],
    ],
    extra: once(narrowPass),
  },
  loop: {
    things: [
      ['boulder', 1.25, 0.3, 0.55],
      ['mound', -1.25, 0.35, 0.6],
    ],
    plants: [
      ['golden', -1.05, -0.95, 1.8, 0.6],
      ['tall', 0.3, -1.45, 2, 0.1],
      ['shrub', 1.3, -0.55, 0.5, 0.4],
    ],
    extra: once(gateOverLava),
  },
  serpent: {
    things: [['stump', 1.25, 0.7, 0.6]],
    plants: [
      ['tall', -1.1, -0.95, 2, 0.5],
      ['palm', 0.25, -1.45, 1.7, 0.1],
      ['bigLeaf', -1.3, 0.4, 0.6, 0.5],
      ['fern', 1.3, -0.5, 0.4, 0.8],
    ],
    extra: once(stoneSerpent),
  },
  crossing: {
    things: [
      ['snapper', -0.95, 0.55, 1],
      ['snapper', 0.65, 0.8, 0.75, 1],
      ['nest', 0.85, -0.6, 0.8],
    ],
    plants: [
      ['treeFern', -0.9, -0.7, 1.7, 0.1],
      ['treeFern', -0.05, -1.35, 1.4, 0.5],
      ['bigLeaf', 1.2, 0.15, 0.6, 0.8],
    ],
    extra: once(signpost),
  },
  spiral: {
    things: [
      ['skeleton', 0.1, 0.45, 1.15],
      ['mound', 1.15, -0.45, 0.8],
    ],
    plants: [
      ['kapok', -0.95, -0.7, 2.3, 0.1, 0.72],
      ['kapok', 0.25, -1.3, 1.9, 0.5, 0.66],
      ['mushrooms', -0.95, 0.75, 0.5, 0.2],
      ['mushrooms', 1.15, 0.6, 0.4, 0.8],
    ],
    extra: once(() => new Kit().join(totem(new Kit(), 1.2, 2, TO_FRONT), placed(-0.2, -0.35))),
  },
  'last-of-the-jungle': {
    things: [
      ['stump', 0.35, 0.75, 0.75],
      ['boulder', 1.25, 0.35, 0.55],
    ],
    plants: [
      // Dark jungle on the left, and a single tree in the sun on the right.
      ['kapok', -1.3, 0.55, 1.8, 0.1, 0.8],
      ['kapok', -1.5, -0.15, 2, 0.5, 0.75],
      ['mushrooms', -0.75, 0.9, 0.45, 0.2],
      ['broad', 0.95, -0.75, 1.5, 0.4, 1.08],
      ['flowers', 1.35, -0.05, 0.4, 0.3],
      ['fern', -0.15, 0.25, 0.45, 0.8],
    ],
  },
  'reed-bank': {
    things: [['boulder', -1.3, 0.45, 0.5]],
    plants: [
      ['broad', -0.95, -1.05, 1.7, 0.2],
      ['reeds', -0.95, -0.05, 1.05, 0.1],
      ['reeds', -0.55, -0.6, 1.2, 0.5],
      ['reeds', 0.1, -1, 1.15, 0.9],
      ['reeds', 0.8, -0.95, 1.05, 0.3],
      ['reeds', 1.25, -0.4, 0.9, 0.7],
      ['horsetail', -1.35, -0.45, 0.9, 0.4],
    ],
    extra: once(jetty),
  },
  'first-ford': {
    things: [['log', 1.15, -0.95, 0.6]],
    plants: [
      ['palm', -1.05, -0.85, 1.9, 0.1],
      ['cycad', 1.35, 0.25, 0.6, 0.5],
      ['reeds', -0.55, -0.95, 0.9, 0.3],
      ['reeds', 0.25, 1.35, 0.7, 0.7],
      ['flowers', -1.3, 0.3, 0.4, 0.6],
    ],
    extra: once(steppingStones),
  },
  'lily-pools': {
    things: [['boulder', 1.3, -0.55, 0.5]],
    plants: [
      ['broad', -1.05, -0.95, 1.5, 0.7, 1.05],
      ['reeds', 0.35, -1.25, 0.95, 0.2],
      ['reeds', -0.35, -1.3, 0.8, 0.6],
      ['flowers', -1.35, 0.35, 0.4, 0.1],
    ],
    extra: once(giantLilies),
  },
  'heron-bend': {
    things: [['log', 1.05, 0.6, 0.6, 0.4]],
    plants: [
      ['golden', -1, -0.95, 1.7, 0.5],
      ['reeds', -0.95, 0.35, 0.95, 0.3],
      ['reeds', 0.7, -0.9, 0.85, 0.7],
      ['flowers', -0.3, 1.1, 0.4, 0.4],
    ],
    extra: once(heron),
  },
  'sailjaws-deep': {
    things: [],
    plants: [
      ['reeds', -1.25, -0.35, 0.95, 0.2],
      ['reeds', 1.25, -0.2, 0.8, 0.7],
    ],
    extra: once(sailInPool),
  },
  'the-rapids': {
    things: [],
    plants: [
      ['palm', -1.05, -0.5, 1.6, 0.7],
      ['reeds', 1.1, -0.35, 0.8, 0.4],
    ],
    extra: once(rapids),
  },
  'driftwood-island': {
    things: [],
    plants: [
      ['palm', 0.25, -0.2, 1.7, 0.2],
      ['palm', -0.25, -0.3, 1.25, 0.8],
      ['flowers', -0.55, 0.15, 0.35, 0.4],
    ],
    extra: once(driftwood),
  },
  'high-water': {
    things: [],
    plants: [
      ['palm', -1.05, -0.75, 1.9, 0.6],
      ['reeds', 1.15, -0.55, 0.9, 0.2],
      ['reeds', -0.3, -1.2, 0.8, 0.9],
    ],
    extra: once(floodedHut),
  },
  'twin-fords': {
    things: [],
    plants: [
      ['palm', 0.1, -0.35, 1.7, 0.4],
      ['reeds', -1.4, -0.65, 0.85, 0.3],
      ['reeds', 1.4, -0.65, 0.85, 0.8],
      ['flowers', 0.4, 0.1, 0.35, 0.5],
    ],
    extra: once(riverBend),
  },
};

/** What makes a level special, about 3 tiles wide and built from what stands in the levels. */
export function createLandmark(level: string): Group {
  const model = new Group();
  const landmark = landmarks[level];
  if (!landmark) return model;
  for (const [id, x, z, scale, turn = 0] of landmark.things) {
    const thing = createJungleObstacle(id);
    if (!thing) throw new Error(`The jungle has no ${id}`);
    thing.position.set(x, 0, z);
    thing.scale.setScalar(scale);
    thing.rotation.y = turn;
    model.add(thing);
  }
  const blocks = new Blocks();
  for (const [kind, x, z, height, choice, shade = 1] of landmark.plants) {
    const tint = new Color(shade, shade, shade);
    const width = height / growthOf(kind).slim;
    blocks.add(plantShape(kind, choice), { x, z, width, height, tint });
  }
  model.add(...blocks.build());
  if (landmark.extra) model.add(landmark.extra());
  return model;
}

/** Two boards that point different ways, where the road crosses itself. */
function signpost(): Kit {
  return new Kit()
    .log([0, 0, 0], [0, 1.35, 0], 0.06, colors.wood, { cap: colors.cut })
    .box([0.85, 0.2, 0.05], [0.2, 1.12, 0.06], colors.paleWood, [0, 0.35, 0.08])
    .box([0.85, 0.2, 0.05], [-0.1, 0.82, 0.08], colors.cut, [0, 1.25, -0.06])
    .rock([0, 0, 0], 0.22, colors.stone, { flat: 0.6 });
}

/** The skull of a triceratops in front of sharpened stakes that were to stop it. */
function stakesAndSkull(): Kit {
  // Built to look along +x.
  const kit = new Kit();
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * 0.3;
    const x = -0.35 - Math.abs(i - 3) * 0.05;
    const tip = [x + 0.42, 0.95 + (i % 2) * 0.12, z] as const;
    kit.log([x, 0, z], [...tip], 0.075, i % 2 ? colors.wood : colors.darkWood);
    kit.cone([...tip], 0.075, 0.2, colors.cut, [0, 0, -0.42], 7);
  }
  kit.log([-0.2, 0.42, -1.1], [-0.2, 0.42, 1.1], 0.05, colors.paleWood, { cap: colors.cut });
  // Turned aside, so that its horns stand out.
  return new Kit()
    .join(kit, placed(0, -0.15, 1, -TO_FRONT))
    .join(skull(), placed(0.3, 0.4, 1.25, 0.15 - TO_FRONT * 2));
}

function skull(): Kit {
  const old = 0xd8c9a0;
  // The frill leans back, with a hole and a rim of knobs on each side.
  const frill = new Kit().ball([0, 0, 0], 0.5, old, [0.16, 1, 1.05]);
  for (let i = 0; i < 9; i++) {
    const turn = ((i - 4) / 4) * 1.75;
    frill.ball([0, Math.cos(turn) * 0.5, Math.sin(turn) * 0.53], 0.075, colors.bone);
  }
  for (const side of [-1, 1])
    frill.ball([0.06, 0.12, side * 0.24], 0.13, colors.dark, [0.35, 1.2, 0.8]);
  const kit = new Kit()
    .join(frill, new Matrix4().makeRotationZ(0.45).setPosition(-0.2, 0.5, 0))
    .ball([0.16, 0.3, 0], 0.27, colors.bone, [1.25, 0.95, 0.85])
    .ball([0.5, 0.17, 0], 0.17, colors.bone, [1.4, 0.95, 0.7])
    .cone([0.72, 0.17, 0], 0.09, 0.2, old, [0, 0, -2.2])
    .cone([0.52, 0.28, 0], 0.07, 0.24, colors.cream, [0, 0, -0.35]);
  for (const side of [-1, 1]) {
    kit.ball([0.3, 0.34, side * 0.2], 0.08, colors.dark).bend(
      [
        [0.18, 0.48, side * 0.15],
        [0.45, 0.78, side * 0.25],
        [0.95, 0.98, side * 0.3],
      ],
      (t) => 0.085 * (1 - t) + 0.008,
      colors.cream,
    );
  }
  return kit;
}

/** Reeds at the water, and a big poison frog on a stone in front of it. */
function frogAndReeds(): Kit {
  const kit = new Kit();
  const reeds = [
    [-0.75, -0.75, 0.95],
    [-0.6, -0.9, 1.15],
    [-0.9, -0.55, 0.8],
    [0.95, -0.7, 1],
    [1.1, -0.5, 0.8],
  ] as const;
  for (const [x, z, height] of reeds) {
    const top = [x + 0.06, height, z + 0.03] as const;
    kit
      .log([x, 0, z], [...top], 0.022, colors.moss)
      .ball([...top], 0.065, colors.darkWood, [1, 2.4, 1]);
  }
  return kit
    .rock([0.65, 0, 0.85], 0.42, colors.stone, { flat: 0.55 })
    .join(frogKit(), placed(0.65, 0.85, 1.7, -TO_FRONT).setPosition(0.65, 0.2, 0.85));
}

/** Two tall rocks with hardly any room between them, and a rope with flags from one to the other. */
function narrowPass(): Kit {
  // Built with the gap along +x, and turned so that one looks into it.
  const kit = new Kit();
  for (const side of [-1, 1]) {
    kit
      .rock([0, 0.1, side * 0.72], 0.58, colors.stone, { flat: 1.3 })
      .rock([-0.05, 0.75, side * 0.66], 0.46, colors.darkStone, { flat: 1.4 })
      .rock([0.02, 1.3, side * 0.6], 0.32, colors.stone, { flat: 1.2 })
      .ball([0, 1.62, side * 0.6], 0.2, colors.moss, [1.1, 0.35, 1.1]);
  }
  const rope = (t: number) => [0.28, 1.4 - Math.sin(t * Math.PI) * 0.16, (t - 0.5) * 1.1] as const;
  kit.bend([rope(0), rope(0.25), rope(0.5), rope(0.75), rope(1)], () => 0.022, colors.rope, 5);
  for (const [i, color] of [colors.red, colors.yellow, colors.teal].entries()) {
    const [x, y, z] = rope(0.27 + i * 0.23);
    kit.cone([x, y - 0.01, z], 0.15, 0.36, color, [Math.PI, 0, 0], 3);
  }
  return new Kit().join(kit, placed(0, 0, 1, -TO_FRONT));
}

/** A few planks on posts that lead into a pool between the reeds. */
function jetty(): Kit {
  const kit = new Kit()
    .ball([0.15, 0, -0.25], 0.95, colors.stone, [1.12, 0.05, 0.92])
    .ball([0.15, 0.015, -0.25], 0.86, colors.teal, [1.12, 0.05, 0.92]);
  // Built along z, and turned so that it comes towards the road.
  const planks = new Kit();
  for (const [z, side] of [
    [-0.55, -1],
    [-0.55, 1],
    [0.45, -1],
    [0.45, 1],
  ] as const)
    planks.log([side * 0.24, 0, z], [side * 0.24, 0.42, z], 0.045, colors.darkWood, {
      cap: colors.cut,
    });
  for (let i = 0; i < 7; i++) {
    const color = i % 3 === 1 ? colors.paleWood : colors.wood;
    planks.box([0.62, 0.05, 0.14], [0, 0.22, -0.55 + i * 0.17], color, [0, (i % 2) * 0.06, 0]);
  }
  return kit.join(planks, placed(0.3, 0.05, 1, TO_FRONT));
}

/** Flat stones through a bend of water, wet up to their tops. */
function steppingStones(): Kit {
  const kit = new Kit()
    .ball([0, 0, 0], 1.02, colors.stone, [0.72, 0.05, 1.3])
    .ball([0, 0.015, 0], 0.93, colors.teal, [0.7, 0.05, 1.3]);
  for (let i = 0; i < 5; i++) {
    const x = -0.95 + i * 0.47;
    const color = i % 2 ? colors.stone : colors.darkStone;
    kit.rock([x, 0.05, 0.12 * (i % 2 ? 1 : -1)], 0.3, color, { flat: 0.45, seed: i + 1 });
  }
  return new Kit().join(kit, placed(0, 0.05, 1, -TO_FRONT));
}

/** A pool with lily pads that a child could stand on, and one big open flower. */
function giantLilies(): Kit {
  const kit = new Kit()
    .ball([0, 0, 0], 1.12, colors.stone, [1.1, 0.05, 0.95])
    .ball([0, 0.015, 0], 1.02, colors.teal, [1.1, 0.05, 0.95]);
  const pads = [
    [-0.6, 0.15, 0.36],
    [0.05, -0.5, 0.3],
    [0.62, -0.1, 0.38],
    [0.1, 0.52, 0.3],
  ] as const;
  for (const [x, z, r] of pads)
    kit
      .ball([x, 0.07, z], r, colors.leaf, [1, 0.1, 1])
      .ball([x, 0.09, z], r * 0.8, colors.moss, [1, 0.1, 1]);
  for (const [count, tilt, long] of [
    [8, 1.05, 0.34],
    [6, 0.55, 0.3],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const petal = new Kit().cone([0, 0, 0], 0.09, long, colors.petal, [0, 0, -tilt], 5);
      const turn = (i / count) * 2 * Math.PI + tilt;
      kit.join(petal, new Matrix4().makeRotationY(turn).setPosition(0.62, 0.13, -0.1));
    }
  }
  return kit.ball([0.62, 0.2, -0.1], 0.09, colors.yellow);
}

/** A heron on one leg in a pool, looking for fish. */
function heron(): Kit {
  const [grey, dark] = [0xa9bccb, 0x3d5468];
  const kit = new Kit()
    .ball([0, 0, 0], 0.8, colors.stone, [1.15, 0.05, 0.9])
    .ball([0, 0.012, 0], 0.72, colors.teal, [1.15, 0.05, 0.9]);
  const bird = new Kit()
    .log([0, 0, 0], [0, 0.62, 0], 0.022, colors.orange)
    .log([0.02, 0.6, 0.06], [0.16, 0.42, 0.06], 0.022, colors.orange)
    .log([0.16, 0.42, 0.06], [0.03, 0.36, 0.06], 0.02, colors.orange)
    .ball([-0.03, 0.74, 0], 0.2, grey, [1.45, 0.85, 0.8])
    .ball([-0.18, 0.72, 0], 0.17, dark, [1.5, 0.5, 0.85])
    .bend(
      [
        [0.18, 0.8, 0],
        [0.34, 0.95, 0],
        [0.22, 1.14, 0],
        [0.32, 1.34, 0],
      ],
      (t) => 0.075 - 0.03 * t,
      0xf4f1e6,
    )
    .ball([0.35, 1.36, 0], 0.085, 0xf4f1e6, [1.2, 0.9, 0.85])
    .cone([0.42, 1.35, 0], 0.035, 0.3, colors.yellow, [0, 0, -Math.PI / 2 - 0.15], 5)
    .cone([0.32, 1.42, 0], 0.03, 0.24, dark, [0, 0, Math.PI / 2 - 0.3], 4)
    .ball([0.39, 1.385, 0.065], 0.016, colors.dark)
    .ball([0.39, 1.385, -0.065], 0.016, colors.dark);
  return kit.join(bird, placed(-0.05, 0, 1, TO_FRONT));
}

/** A dark pool, out of which only a torn sail shows. */
function sailInPool(): Kit {
  const { stone, teal, dark, cream } = colors;
  const kit = new Kit()
    .ball([0, 0, 0], 1.2, stone, [1.1, 0.05, 0.85])
    .ball([0, 0.014, 0], 1.13, teal, [1.1, 0.05, 0.85])
    .ball([0, 0.03, 0], 0.72, 0x1d5f74, [1.2, 0.05, 0.6])
    .ball([0, 0.04, 0], 0.56, dark, [1, 0.12, 0.2]);
  const sail = new Kit();
  const high = (x: number) => 0.12 + 0.72 * Math.cos(x * 2.3) ** 0.8;
  const bands = [0x7a2f2a, 0xc2502c, 0xe8923a, 0x7a2f2a];
  for (let i = 0; i < 9; i++) {
    const x = -0.52 + i * 0.13;
    const top = high(x) * (i % 3 === 1 ? 0.88 : 1);
    bands.forEach((color, k) => {
      const each = top / bands.length;
      sail.box([0.125, each, 0.035], [x, (k + 0.5) * each, 0], color);
    });
    sail.log([x - 0.065, 0, 0], [x - 0.065, top + 0.05, 0], 0.018, 0x3d2320);
  }
  kit.join(sail, placed(0, 0, 1, 0.35));
  // His eyes, just above the water.
  for (const z of [-0.09, 0.07]) kit.ball([0.86, 0.09, z - 0.3], 0.055, 0xff8a1f);
  for (const [x, z] of [
    [0.55, 0.45],
    [-0.75, 0.35],
  ] as const)
    kit.ball([x, 0.05, z], 0.1, cream, [1.6, 0.05, 0.4]);
  return kit;
}

/** Water that falls over rocks into a white pool. */
function rapids(): Kit {
  const { stone, darkStone, teal, cream } = colors;
  const kit = new Kit()
    .ball([0, 0, 0.5], 0.95, stone, [1.15, 0.05, 0.7])
    .ball([0, 0.015, 0.5], 0.88, teal, [1.15, 0.05, 0.7])
    .ball([0, 0.03, 0.22], 0.46, cream, [1.2, 0.08, 0.6]);
  // Steps of rock, each with water on it and falling from it.
  for (const i of [0, 1, 2]) {
    const [y, z] = [0.3 + 0.28 * i, -0.4 * i];
    kit.box([0.74, y, 0.42], [0, y / 2, z - 0.1], i % 2 ? stone : darkStone);
    kit.box([0.5, 0.03, 0.44], [0, y + 0.012, z - 0.1], teal);
    kit.box([0.5, 0.3, 0.04], [0, y - 0.13, z + 0.12], teal);
    for (const x of [-0.16, 0.02, 0.17])
      kit.box([0.07, 0.31, 0.02], [x, y - 0.13, z + 0.145], cream);
    for (const side of [-1, 1])
      kit.rock([side * 0.46, y * 0.75, z - 0.05], 0.2 + 0.03 * i, side > 0 ? stone : darkStone);
  }
  for (const [x, z, size] of [
    [-0.6, 0.62, 0.16],
    [0.5, 0.75, 0.13],
    [0.15, 0.95, 0.1],
  ] as const)
    kit.rock([x, 0.05, z], size, stone);
  return kit;
}

/** An island with pale wood washed up on its beach. */
function driftwood(): Kit {
  const kit = new Kit()
    .ball([0, 0, 0], 1.18, colors.teal, [1.15, 0.05, 0.9])
    .ball([0, 0.02, 0], 0.86, colors.cream, [1.15, 0.07, 0.86])
    .ball([-0.05, 0.05, -0.08], 0.66, colors.leaf, [1.15, 0.1, 0.8]);
  const wood = colors.paleWood;
  kit.log([0.15, 0.13, 0.62], [0.95, 0.2, 0.3], 0.075, wood);
  kit.log([0.6, 0.17, 0.42], [0.72, 0.48, 0.55], 0.035, wood);
  kit.log([-0.85, 0.12, 0.35], [-0.2, 0.15, 0.66], 0.06, wood);
  kit.log([-0.6, 0.14, 0.45], [-0.72, 0.38, 0.5], 0.03, wood);
  return kit;
}

/** A hut on stilts in the flood, with marks for how high the water came on a pole next to it. */
function floodedHut(): Kit {
  const kit = new Kit()
    .ball([0, 0, 0], 1.12, colors.stone, [1.1, 0.05, 0.95])
    .ball([0, 0.012, 0], 1.04, colors.teal, [1.1, 0.05, 0.95]);
  const home = new Kit();
  for (const x of [-0.36, 0.36])
    for (const z of [-0.3, 0.3])
      home.log([x, 0, z], [x * 0.95, 0.62, z * 0.95], 0.045, colors.darkWood);
  home.box([0.95, 0.07, 0.82], [0, 0.6, 0], colors.wood);
  home.box([0.62, 0.42, 0.5], [0, 0.84, 0], colors.paleWood);
  home.box([0.2, 0.3, 0.03], [0, 0.79, 0.26], colors.dark);
  home.cone([0, 1.02, 0], 0.66, 0.5, colors.straw, [0, Math.PI / 4, 0], 4);
  // The ladder.
  for (const x of [-0.09, 0.09]) home.log([x, 0.02, 0.72], [x, 0.62, 0.42], 0.02, colors.wood);
  for (const t of [0.25, 0.5, 0.75])
    home.log(
      [-0.11, 0.02 + 0.6 * t, 0.72 - 0.3 * t],
      [0.11, 0.02 + 0.6 * t, 0.72 - 0.3 * t],
      0.017,
      colors.cut,
    );
  kit.join(home, placed(-0.15, -0.1, 1, TO_FRONT));
  kit.log([0.85, 0, 0.25], [0.85, 1, 0.25], 0.045, colors.cream);
  for (const [i, y] of [0.25, 0.45, 0.65, 0.85].entries())
    kit.log([0.85, y, 0.25], [0.85, y + 0.08, 0.25], 0.052, i % 2 ? colors.teal : colors.red);
  return kit;
}

/** A bend of water around dry ground, with a row of flat stones through it on either side. */
function riverBend(): Kit {
  const kit = new Kit();
  const bend = (width: number, y: number, color: number) =>
    kit.bend(
      [
        [-0.95, y, -1.2],
        [-0.95, y, -0.3],
        [-0.65, y, 0.6],
        [0, y, 0.95],
        [0.65, y, 0.6],
        [0.95, y, -0.3],
        [0.95, y, -1.2],
      ],
      () => width,
      color,
      8,
    );
  // Mostly under the ground, so that only a flat strip shows.
  bend(0.38, -0.32, colors.stone);
  bend(0.35, -0.27, colors.teal);
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++)
      kit.rock(
        [side * (0.6 + i * 0.32), 0.04, -0.2],
        0.17,
        i % 2 ? colors.stone : colors.darkStone,
        {
          flat: 0.5,
          seed: i + 2,
        },
      );
  return kit;
}

/** A round gate of old stones, like the loop of the level's road, over a pool of lava. */
function gateOverLava(): Kit {
  // Built with its opening along x, and turned so that one looks through it.
  const kit = new Kit();
  const stones = 13;
  for (let i = 0; i < stones; i++) {
    const turn = (i / stones) * 2 * Math.PI;
    const color = i % 3 === 0 ? colors.darkStone : colors.stone;
    kit.rock([-0.1, 0.8 + Math.cos(turn) * 0.72, Math.sin(turn) * 0.72], 0.24, color, {
      seed: i + 1,
    });
  }
  kit.ball([0.55, 0, 0], 0.46, colors.darkStone, [1, 0.24, 1.25]);
  kit.ball([0.55, 0.05, 0], 0.38, colors.orange, [1, 0.22, 1.25]);
  kit.ball([0.6, 0.09, 0.05], 0.22, colors.yellow, [1, 0.24, 1.3]);
  return new Kit().join(kit, placed(0, 0, 1, -TO_FRONT));
}

/** A serpent of old stone with painted rings. It winds through the ground like the level's road. */
function stoneSerpent(): Kit {
  // Built from its tail to its head along z, and turned so that one sees it from the side.
  const kit = new Kit();
  kit.bend(
    [
      [0, 0.12, 1.35],
      [0, -0.1, 1.1],
      [0, 0.42, 0.75],
      [0, -0.12, 0.4],
      [0, 0.55, 0],
      [0, -0.12, -0.4],
      [0, 0.45, -0.68],
      [0.05, 1.1, -0.62],
      [0.2, 1.4, -0.72],
    ],
    (t) => 0.05 + 0.14 * Math.min(1, t * 3),
    (t) => [colors.stone, colors.stone, colors.teal, colors.yellow][Math.floor(t * 24) % 4] ?? 0,
    8,
  );
  kit.ball([0.32, 1.42, -0.78], 0.27, colors.stone, [1.25, 0.7, 1]);
  for (const side of [-1, 1]) {
    kit.ball([0.42, 1.55, -0.78 + side * 0.16], 0.075, colors.yellow);
    kit.bend(
      [
        [0.58, 1.36, -0.78],
        [0.76, 1.3, -0.78 + side * 0.02],
        [0.9, 1.22, -0.78 + side * 0.12],
      ],
      () => 0.025,
      colors.red,
      5,
    );
  }
  return new Kit().join(kit, placed(0, 0, 1, -TO_FRONT));
}

/** The village that the player protects, where the road begins. */
export const createHome = once(() =>
  new Kit()
    .join(hut(1, colors.red), placed(-0.8, -0.6, 0.85, -0.5))
    .join(hut(2, colors.teal), placed(0.75, -0.95, 0.7, -1))
    .join(hut(3, colors.orange), placed(-1, 0.95, 0.65, 0.1))
    .join(storehouse(), placed(-0.05, -1.9, 0.7, -0.8))
    .join(torch(), placed(0.35, 0.6, 0.8))
    .join(totem(new Kit(), 1.2, 1, TO_FRONT), placed(1.15, 0.1, 0.9)),
);

function placed(x: number, z: number, scale = 1, turn = 0): Matrix4 {
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(scale, scale, scale))
    .setPosition(x, 0, z);
}
