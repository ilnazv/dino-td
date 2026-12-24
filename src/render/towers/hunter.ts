import { colors, Kit, once } from './kit';

const sides = [1, -1] as const;

/** The height of the floor. */
export const PLATFORM = 0.7;

/** Four legs, a floor, and a fence at the back. It stands still. */
export const createLookout = once(
  () => {
    const kit = new Kit();
    for (const x of sides) {
      for (const z of sides) {
        kit.log([x * 0.36, 0, z * 0.36], [x * 0.27, PLATFORM, z * 0.27], 0.06, colors.wood, {
          cap: colors.cut,
        });
        kit.rock([x * 0.37, 0.04, z * 0.37], 0.12, colors.stone, {
          seed: x + 3 * z + 5,
          flat: 0.7,
          moss: 0.8,
        });
        kit.winding([x * 0.3, 0.5, z * 0.3], [x * 0.285, 0.6, z * 0.285], 0.078, 3);
      }
      kit.log([x * 0.34, 0.12, -0.34], [x * 0.29, 0.6, 0.3], 0.032, colors.darkWood);
      kit.log([-0.34, 0.12, x * 0.34], [0.3, 0.6, x * 0.29], 0.032, colors.darkWood);
    }
    for (let i = 0; i < 6; i++) {
      const z = -0.36 + i * 0.144;
      const color = [colors.wood, colors.paleWood, 0x9b6a3d][i % 3] ?? colors.wood;
      kit.box([0.88 - (i % 2) * 0.06, 0.06, 0.13], [0.01 * (i % 3), PLATFORM, z], color);
    }
    // A fence with straw caps, like the one around the village.
    for (const [x, z] of [
      [-0.38, -0.38],
      [-0.38, 0],
      [-0.38, 0.38],
      [0, -0.38],
      [0.38, -0.38],
    ] as const) {
      kit.log([x, PLATFORM, z], [x, PLATFORM + 0.24, z], 0.034, colors.darkWood, { sides: 5 });
      kit.cone([x, PLATFORM + 0.24, z], 0.045, 0.08, colors.straw, undefined, 5);
    }
    kit.log([-0.38, PLATFORM + 0.16, -0.4], [-0.38, PLATFORM + 0.16, 0.42], 0.022, colors.darkWood);
    kit.log([-0.4, PLATFORM + 0.16, -0.38], [0.42, PLATFORM + 0.16, -0.38], 0.022, colors.darkWood);
    // A painted hide hangs down in front.
    kit.box([0.03, 0.34, 0.34], [0.37, 0.5, 0], colors.hide, [0, 0, 0.1]);
    kit.box([0.035, 0.05, 0.34], [0.355, 0.36, 0], colors.red, [0, 0, 0.1]);
    kit.eye([0.4, 0.52, 0], 0.07);
    return kit;
  },
  { grounded: true },
);
/** Stands on y = 0 and faces +x, like all parts of the hunter. */
export const createBody = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    kit.log([0, 0.03, z * 0.075], [0, 0.2, z * 0.06], 0.045, colors.skin);
    kit.ball([0.035, 0.03, z * 0.08], 0.055, colors.darkWood, [1.4, 0.7, 1], 0);
  }
  kit.lathe(
    [
      [0.19, 0.15],
      [0.17, 0.27],
      [0.135, 0.43],
      [0.06, 0.48],
    ],
    (i, k) => ((i * 5 + k * 3) % 7 === 0 ? colors.dark : colors.orange),
    11,
  );
  kit.lathe(
    [
      [0, 0.17],
      [0.19, 0.15],
    ],
    colors.dark,
    11,
  );
  kit.ring([0, 0.27, 0], 0.168, 0.022, colors.darkWood);
  kit.box([0.03, 0.06, 0.06], [0.185, 0.27, 0], colors.bone);
  kit.around(7, (tooth) =>
    tooth.cone([0.115, 0.46, 0], 0.02, 0.06, colors.bone, [0, 0, Math.PI - 0.3], 4),
  );
  return kit;
});
/** Placed around the neck. */
export const createHead = once(() => {
  const kit = new Kit().ball([0, 0.13, 0], 0.15, colors.skin, [1, 0.95, 1]);
  kit.ball([-0.045, 0.18, 0], 0.152, colors.dark, [1, 0.88, 1.03]);
  for (const [x, y, z] of [
    [-0.14, 0.05, 0.08],
    [-0.15, 0.04, -0.07],
    [-0.02, 0.31, 0.02],
    [-0.1, 0.3, -0.06],
  ] as const) {
    kit.rock([x, y, z], 0.058, colors.dark, { seed: x * 90, fine: 0 });
  }
  kit.ring([-0.01, 0.185, 0], 0.158, 0.022, colors.red, [Math.PI / 2, 0.12, 0]);
  for (const z of sides) kit.eye([0.128, 0.13, z * 0.06], 0.036, 0xffffff);
  kit.ball([0.155, 0.09, 0], 0.03, 0xb5744a, [1, 1, 1], 0);
  kit.leaf([-0.12, 0.22, 0.06], [-0.26, 0.5, 0.1], [0, 0.3, 1], 0.09, colors.teal, colors.cream);
  kit.leaf(
    [-0.12, 0.22, -0.03],
    [-0.32, 0.42, -0.06],
    [0, 0.3, 1],
    0.08,
    colors.red,
    colors.yellow,
  );
  return kit;
});
/** Points up from the shoulder. */
export const createThrowingArm = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 0.22, 0], 0.042, colors.skin, { r2: 0.036 })
    .ring([0, 0.16, 0], 0.042, 0.015, colors.bone)
    .ball([0, 0.24, 0], 0.05, colors.skin, [1, 1, 1], 0),
);
/** Points forwards from the shoulder. */
export const createAimingArm = once(() =>
  new Kit()
    .log([0, 0, 0], [0.2, 0.03, -0.03], 0.042, colors.skin, { r2: 0.034 })
    .ball([0.22, 0.035, -0.035], 0.046, colors.skin, [1, 1, 1], 0),
);

/** A spear with a stone tip that points along +x, with its middle at the origin. */
export const createSpear = once(() => {
  const kit = new Kit().log([-0.34, 0, 0], [0.26, 0, 0], 0.028, colors.paleWood, {
    sides: 6,
    cap: colors.cut,
  });
  kit.leaf([0.2, 0, 0], [0.45, 0, 0], [0, 0, 1], 0.14, colors.darkStone, 0xb9b5ad, 0.45);
  kit.winding([0.17, 0, 0], [0.25, 0, 0], 0.042, 3, colors.red);
  for (const s of sides)
    kit.leaf([-0.22, 0, 0], [-0.4, s * 0.075, 0], [0, 1, 0], 0.07, colors.teal, colors.cream);
  for (const s of sides)
    kit.leaf([-0.22, 0, 0], [-0.4, 0, s * 0.075], [0, 0, 1], 0.07, colors.teal, colors.cream);
  return kit;
});
