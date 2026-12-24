import { colors, Kit, once } from './kit';

const sides = [1, -1] as const;

/** Wheels, posts and crossbar. It faces +x. */
export const createFrame = once(
  () => {
    const kit = new Kit();
    for (const z of sides) {
      kit.log([-0.47, 0.2, z * 0.24], [0.47, 0.2, z * 0.24], 0.06, colors.wood, {
        cap: colors.cut,
      });
      kit.log([0.1, 0.2, z * 0.24], [0.1, 0.82, z * 0.2], 0.055, colors.wood, { cap: colors.cut });
      kit.log([-0.3, 0.24, z * 0.24], [0.08, 0.7, z * 0.21], 0.038, colors.darkWood);
      kit.log([0.42, 0.24, z * 0.24], [0.13, 0.7, z * 0.21], 0.038, colors.darkWood);
      kit.winding([0.1, 0.62, z * 0.215], [0.1, 0.74, z * 0.21], 0.08, 3);
      kit.cone([0.1, 0.82, z * 0.2], 0.075, 0.13, colors.straw, undefined, 6);
      for (const x of [-0.29, 0.29]) {
        // Wheels are slices of a tree.
        kit.log([x, 0.17, z * 0.31], [x, 0.17, z * 0.4], 0.17, colors.darkWood, {
          sides: 10,
          cap: colors.cut,
        });
        kit.log([x, 0.17, z * 0.39], [x, 0.17, z * 0.408], 0.1, colors.darkWood, {
          sides: 9,
          cap: 0xc99c62,
        });
        kit.log([x, 0.17, z * 0.39], [x, 0.17, z * 0.45], 0.04, colors.darkWood, { sides: 6 });
      }
    }
    for (const x of [-0.4, 0.4])
      kit.log([x, 0.23, -0.3], [x, 0.23, 0.3], 0.048, colors.darkWood, { cap: colors.cut });
    kit.log([0.12, 0.76, -0.28], [0.12, 0.76, 0.28], 0.05, colors.darkWood, { cap: colors.cut });
    kit.log([0.09, 0.76, -0.11], [0.09, 0.76, 0.11], 0.085, colors.hide, { sides: 7 });
    kit.winding([0, 0.3, -0.2], [0, 0.3, 0.2], 0.085, 6);
    // Horns on the front.
    for (const z of sides)
      kit.bend(
        [
          [0.46, 0.22, z * 0.13],
          [0.6, 0.24, z * 0.16],
          [0.68, 0.38, z * 0.16],
        ],
        (t) => 0.045 * (1 - t) + 0.005,
        colors.bone,
        5,
      );
    return kit;
  },
  { grounded: true },
);
/** From the pivot to the tip of the arm. */
export const ARM = 0.66;

/** Points up from the pivot, with a basket at its tip that opens to +x. */
export const createArm = once(() => {
  const kit = new Kit().log([0, -0.04, 0], [0, ARM, 0], 0.05, colors.paleWood, {
    r2: 0.042,
    cap: colors.cut,
  });
  kit.winding([0, 0.3, 0], [0, 0.42, 0], 0.062, 3);
  kit.log([-0.02, ARM - 0.02, 0], [0.02, ARM - 0.02, 0], 0.15, colors.wood, { sides: 9 });
  kit.ring([0.05, ARM - 0.02, 0], 0.15, 0.03, colors.rope, [0, Math.PI / 2, 0]);
  kit.ring([0.09, ARM - 0.02, 0], 0.16, 0.026, colors.straw, [0, Math.PI / 2, 0]);
  return kit;
});

/** A mossy boulder like the ones on the map. */
export const createBoulder = once(() => {
  const kit = new Kit().rock([0, 0, 0], 0.19, colors.stone, { seed: 7, rough: 0.3, moss: 0.55 });
  return kit.rock([0.1, -0.06, 0.08], 0.09, colors.darkStone, { seed: 3, fine: 0 });
});
