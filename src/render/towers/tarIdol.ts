import { colors, Kit, once } from './kit';

const sides = [1, -1] as const;
/** The idol looks at the camera of the game, as this tower never turns. */
const toCamera = Math.PI / 4;
const bark = [0x8a5a34, 0x7b4f2e, 0x966539];
const ochre = 0xc8502c;
const LEAF = 0x4f8f3e;
const LEAF_LIGHT = 0x6bad4f;

/** Field stones around a puddle of tar, with some grass between them. */
export const createIdolStones = once(
  () => {
    const kit = new Kit().disc([0, 0.02, 0], 0.5, colors.tar, 11);
    kit.around(
      10,
      (k, i) =>
        k.rock([0.5 + 0.03 * (i % 2), 0.05, 0], 0.115 + 0.03 * ((i * 0.618) % 1), stoneOf(i), {
          seed: i + 4,
          flat: 0.8,
          moss: 0.8,
        }),
      0.2,
    );
    kit.around(
      3,
      (k) => {
        for (const s of [1, 0, -1])
          k.leaf(
            [0.54, 0.02, 0.05 * s],
            [0.66, 0.24 - 0.05 * Math.abs(s), 0.13 * s],
            [0, 0, 1],
            0.08,
            LEAF,
            LEAF_LIGHT,
          );
      },
      1.7,
    );
    return kit;
  },
  { grounded: true },
);
const stoneOf = (i: number) => (i % 3 ? colors.stone : colors.darkStone);

/** A fat idol cut from a tree stump, with horns of bone. Tar fills its hollow head and its mouth. */
export const createStumpIdol = once(
  () => {
    const kit = new Kit();
    kit.lathe(
      [
        [0.37, 0],
        [0.33, 0.12],
        [0.35, 0.28],
        [0.31, 0.42],
        [0.35, 0.56],
        [0.36, 0.8],
        [0.32, 0.96],
      ],
      (ring, side) => bark[(ring * 2 + side * 5) % 3] ?? colors.wood,
      11,
    );
    // The cut edge of the hollow head.
    kit.lathe(
      [
        [0.32, 0.96],
        [0.25, 0.97],
        [0.24, 0.9],
      ],
      (_, side) => (side % 3 ? colors.cut : colors.paleWood),
      11,
    );
    kit.disc([0, 0.93, 0], 0.25, colors.tar, 11);
    // The stump broke off, so splinters stand around the hollow, highest at the back.
    kit.around(
      11,
      (k, i) => {
        const back = 0.5 - 0.5 * Math.cos((i / 11) * 2 * Math.PI);
        const height = 0.07 + 0.2 * back + 0.07 * ((i * 0.618) % 1);
        const lean = 0.12 * (((i * 0.618) % 1) - 0.5);
        k.cone(
          [0.285, 0.88, 0],
          0.1,
          height + 0.06,
          bark[i % 3] ?? colors.wood,
          [lean, 0.4, -0.06],
          5,
        );
        // The pale wood inside shows where it broke.
        k.cone([0.262, 0.9, 0], 0.075, height, colors.paleWood, [lean, 0.4, -0.04], 4);
      },
      toCamera,
    );
    // Moss and a small fern on its shoulder.
    kit.around(
      1,
      (k) => {
        k.rock([0.3, 0.9, 0], 0.12, colors.moss, { seed: 5, flat: 0.55, fine: 0 });
        for (const s of [1, 0, -1])
          k.leaf(
            [0.32, 0.92, 0.03 * s],
            [0.52, 1.02 - 0.05 * Math.abs(s), 0.17 * s],
            [0, 0, 1],
            0.09,
            LEAF,
            LEAF_LIGHT,
          );
      },
      toCamera + 2.2,
    );
    // Roots.
    kit.around(
      6,
      (k, i) =>
        k.bend(
          [
            [0.28, 0.2, 0],
            [0.38, 0.09, 0.02],
            [0.47 + 0.03 * (i % 2), 0.02, 0.05],
          ],
          (t) => 0.085 - 0.045 * t,
          bark[i % 3] ?? colors.wood,
          5,
        ),
      toCamera + Math.PI / 6,
    );
    kit.winding([0, 0.4, 0], [0, 0.48, 0], 0.345, 2);
    kit.around(1, face, toCamera);
    // Over the back of the head, away from the face.
    kit.around(
      2,
      (k, i) => {
        const length = 0.28 + 0.12 * i;
        k.bend(
          [0.95, 0.95 - length / 2, 0.95 - length].map((y) => [0.355, y, 0] as const),
          (t) => 0.05 - 0.014 * t,
          colors.tar,
          5,
        );
        k.ball([0.355, 0.95 - length, 0], 0.052, colors.tar, [0.8, 1.2, 1], 0);
      },
      toCamera + Math.PI / 2,
    );
    return kit;
  },
  { grounded: true },
);

function face(kit: Kit): void {
  // A wide mouth that tar pours out of, down to the puddle.
  kit.ball([0.3, 0.57, 0], 0.17, colors.dark, [0.55, 0.62, 1.2]);
  kit.bend(
    [
      [0.33, 0.56, 0],
      [0.42, 0.5, 0],
      [0.425, 0.3, 0.01],
      [0.45, 0.03, 0],
    ],
    (t) => 0.075 + 0.025 * t,
    (ring, side) => (ring > 1 && side === 3 ? colors.tarLight : colors.tar),
    7,
  );
  for (const z of sides) {
    kit.cone([0.385, 0.67, z * 0.06], 0.036, 0.1, colors.bone, [Math.PI, 0, 0], 4);
    kit.cone([0.355, 0.66, z * 0.135], 0.034, 0.09, colors.bone, [Math.PI, 0, 0], 4);
    kit.cone([0.355, 0.49, z * 0.14], 0.038, 0.12, colors.bone, undefined, 4);
    // Deep-set round eyes under a heavy brow.
    kit.ball([0.315, 0.79, z * 0.135], 0.092, colors.cut, [0.6, 1, 1]);
    kit.eye([0.35, 0.79, z * 0.14], 0.066, colors.yellow, z * 0.2);
    kit.log([0.375, 0.845, 0], [0.27, 0.93, z * 0.27], 0.048, colors.darkWood, {
      r2: 0.036,
      sides: 6,
    });
    // Ochre rubbed on with fingers.
    for (const i of [0, 1])
      kit.box([0.03, 0.028, 0.1], [0.29 - i * 0.012, 0.67 - i * 0.055, z * 0.215], ochre, [
        z * 0.25,
        z * 0.75,
        0,
      ]);
    // Horns.
    kit.log([0, 0.8, z * 0.3], [0, 0.83, z * 0.41], 0.09, colors.darkWood, { r2: 0.08, sides: 7 });
    kit.bend(
      [
        [0, 0.82, z * 0.37],
        [0.03, 0.87, z * 0.55],
        [0.07, 1.05, z * 0.64],
        [0.1, 1.24, z * 0.57],
      ],
      (t) => 0.075 * (1 - t) + 0.008,
      (ring) => (ring < 3 ? 0xd3c39a : colors.bone),
      6,
    );
    // Stubby arms with hands on the belly.
    kit.bend(
      [
        [0.02, 0.44, z * 0.31],
        [0.14, 0.3, z * 0.4],
        [0.32, 0.25, z * 0.2],
      ],
      (t) => 0.072 - 0.015 * t,
      colors.darkWood,
      6,
    );
    for (const i of [-1, 0, 1])
      kit.ball([0.355, 0.25 + i * 0.045, z * 0.165], 0.03, colors.wood, [1, 0.8, 1.4], 0);
  }
  // A broad nose.
  kit.ball([0.385, 0.735, 0], 0.07, colors.wood, [0.9, 0.85, 1.05]);
}
