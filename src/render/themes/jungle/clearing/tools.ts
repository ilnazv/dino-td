import type { Triple } from '../../../dinos/look';
import { colors, Kit, once } from '../../../towers/kit';

// All are held at the origin of the hands and point away from the body along +x.

export const createAxe = once(() =>
  new Kit()
    .log([0.12, 0, 0], [0.66, 0, 0], 0.022, colors.paleWood, { sides: 6, cap: colors.cut })
    .leaf([0.58, 0.05, 0], [0.58, -0.17, 0], [1, 0, 0], 0.17, colors.darkStone, 0xb9b5ad, 0.3)
    .winding([0.54, 0, 0], [0.63, 0, 0], 0.036, 3, colors.red),
);

export const createPick = once(() => {
  const head: Triple[] = [
    [0.52, 0.17, 0],
    [0.62, 0, 0],
    [0.54, -0.2, 0],
  ];
  return new Kit()
    .log([0.12, 0, 0], [0.64, 0, 0], 0.024, colors.wood, { sides: 6, cap: colors.cut })
    .bend(head, (t) => 0.012 + 0.03 * Math.sin(Math.PI * t), colors.bone)
    .winding([0.56, 0, 0], [0.66, 0, 0], 0.042, 3, colors.rope);
});

/** Hangs from the hands. */
export const createBucket = once(() => {
  const kit = new Kit().lathe(
    [
      [0, -0.3],
      [0.085, -0.3],
      [0.125, -0.12],
      [0.1, -0.13],
      [0, -0.16],
    ],
    (i, side) => {
      if (i > 2) return 0x54b3bf;
      return side % 2 ? colors.wood : colors.paleWood;
    },
    10,
  );
  kit.ring([0, -0.16, 0], 0.118, 0.012, colors.rope);
  for (const z of [1, -1]) kit.log([0, -0.12, z * 0.115], [0, 0.03, 0], 0.01, colors.rope);
  return kit;
});

/** What the crew carries away, across the hands. */
export const createBone = once(() => {
  const kit = new Kit().log([0.25, 0.05, -0.24], [0.25, 0.05, 0.24], 0.035, colors.bone);
  for (const z of [1, -1]) {
    for (const x of [1, -1]) kit.ball([0.25 + x * 0.03, 0.05, z * 0.25], 0.05, colors.bone);
  }
  return kit;
});

export const createEgg = once(() =>
  new Kit().ball([0.24, 0.1, 0], 0.12, 0xf2e6cb, [0.85, 1.2, 0.85]),
);

export const createTwigs = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 7; i++) {
    const [x, y] = [0.2 + (i % 3) * 0.05, 0.05 + Math.floor(i / 3) * 0.045];
    const color = [0x8f6a3e, 0xa9834f, 0x6f4e2c][i % 3] ?? colors.wood;
    kit.log([x, y, -0.22 - (i % 2) * 0.05], [x + 0.03, y + 0.02, 0.24], 0.018, color, { sides: 5 });
  }
  return kit;
});
