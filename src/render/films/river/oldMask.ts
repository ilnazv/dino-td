import { Kit, once } from '../../towers/kit';

const [BONE, DARK, HOLE] = [0xcfc4a4, 0x5d4a3a, 0x1a1412];
const both = [-1, 1] as const;

/** An old mask made of a dino's skull, with horns and worn feathers. It looks along x, and hangs from its top. */
export const createOldMask = once(() => {
  const kit = new Kit().ball([-0.12, -0.25, 0], 0.25, BONE, [1, 0.9, 0.92]).bend(
    [
      [0.02, -0.28, 0],
      [0.26, -0.33, 0],
      [0.48, -0.41, 0],
    ],
    (t) => 0.18 - t * 0.08,
    (ring, side) => (Math.floor(side * 6 + ring) % 5 === 0 ? DARK : BONE),
    7,
  );
  for (const z of both) {
    kit
      .ball([0.05, -0.18, z * 0.16], 0.1, HOLE, [1, 0.85, 0.6])
      .ball([0.45, -0.34, z * 0.06], 0.028, HOLE, [1, 0.8, 0.6], 0)
      .bend(
        [
          [-0.16, -0.08, z * 0.14],
          [-0.3, 0.12, z * 0.32],
          [-0.26, 0.4, z * 0.38],
        ],
        (t) => 0.052 - t * 0.042,
        DARK,
        6,
      );
    for (let i = 0; i < 5; i++)
      kit.cone(
        [0.16 + i * 0.075, -0.4 - i * 0.012, z * (0.14 - i * 0.014)],
        0.026,
        0.11 - (i % 2) * 0.04,
        BONE,
        [Math.PI + z * 0.12, 0, 0],
        4,
      );
  }
  for (let i = -2; i <= 2; i++) {
    const turn = i * 0.36;
    const [side, up] = [Math.sin(turn), Math.cos(turn)];
    kit.leaf(
      [-0.22, -0.08, side * 0.16],
      [-0.5, 0.12 + up * 0.26, side * 0.6],
      [0, -side, up],
      0.14,
      0x4d3b40,
      i % 2 ? 0x8a5a4a : 0x5f7f84,
    );
  }
  return kit;
});

/** A crooked pole with a crossbeam. What hangs from it goes to `HOOK`. */
export const createPole = once(() =>
  new Kit()
    .bend(
      [
        [0, -0.1, 0],
        [0.03, 0.5, 0.02],
        [-0.02, 1.12, 0],
      ],
      (t) => 0.034 - t * 0.01,
      0x6e4e32,
    )
    .log([-0.03, 1.02, 0], [0.3, 1.1, 0], 0.018, 0x6e4e32)
    .log([0.26, 1.09, 0], [0.26, 0.95, 0], 0.007, 0xe0c48c)
    .winding([0, 0.97, 0], [-0.01, 1.08, 0], 0.036, 3),
);
export const HOOK = [0.26, 0.98, 0] as const;
