import { Group, type Object3D } from 'three';
import { colors, glow, Kit, once } from './kit';
import type { SprayRig } from './sprayer';

const sides = [1, -1] as const;

/** Something thick running down the outside of something round. */
export function runs(
  kit: Kit,
  from: number,
  length: number,
  radius: (y: number) => number,
  count: number,
  color: number = colors.tar,
): void {
  kit.around(
    count,
    (k, i) => {
      const end = from - length * (0.55 + 0.45 * ((i * 0.618) % 1));
      k.bend(
        [from, (from + end) / 2, end].map((y) => [radius(y), y, 0] as const),
        (t) => 0.045 - 0.012 * t,
        color,
        5,
      );
      k.ball([radius(end), end, 0], 0.05, color, [0.8, 1.2, 1], 0);
    },
    0.4,
  );
}

/** Logs in a ring of stones, and the posts that hold the pot. It stands still. */
const createHearth = once(
  () => {
    const kit = new Kit().disc([0, 0.012, 0], 0.4, 0x4d4038, 11);
    kit.around(9, (k, i) =>
      k.rock([0.39, 0.055, 0], 0.115, i % 3 ? colors.stone : colors.darkStone, {
        seed: i + 2,
        flat: 0.8,
        moss: 0.8,
      }),
    );
    kit.around(
      4,
      (k) => k.log([0.05, 0.1, 0], [0.32, 0.04, 0.04], 0.045, colors.darkWood, { cap: 0xe8842f }),
      0.3,
    );
    // Forked posts hold it up.
    for (const x of sides) {
      kit.log([x * 0.46, 0, 0], [x * 0.43, 0.62, 0], 0.05, colors.wood, { cap: colors.cut });
      for (const z of sides)
        kit.log([x * 0.43, 0.6, 0], [x * 0.44, 0.76, z * 0.08], 0.034, colors.wood, {
          cap: colors.cut,
        });
      kit.winding([x * 0.435, 0.5, 0], [x * 0.43, 0.6, 0], 0.064, 3);
    }
    return kit;
  },
  { grounded: true },
);
/** Makes copper pots full of something, with some of it running down their sides. */
export const potOf = (liquid: number) =>
  once(() => {
    const kit = new Kit();
    kit.lathe(
      [
        [0.02, 0.2],
        [0.2, 0.23],
        [0.33, 0.36],
        [0.35, 0.5],
        [0.29, 0.63],
        [0.27, 0.67],
        [0.34, 0.72],
        [0.34, 0.76],
        [0.28, 0.76],
      ],
      (i, k) =>
        i === 3 && k % 2
          ? colors.yellow
          : i >= 5
            ? 0xe0935a
            : (i + k) % 4
              ? colors.copper
              : 0xb0673a,
      12,
    );
    kit.disc([0, 0.715, 0], 0.3, liquid, 12);
    for (const x of sides) kit.ring([x * 0.38, 0.62, 0], 0.065, 0.022, 0x8a4f2a, [0, 0, 0]);
    runs(kit, 0.75, 0.32, (y) => (y > 0.7 ? 0.335 : y > 0.6 ? 0.315 : 0.345), 5, liquid);
    return kit;
  });
const createTarPot = potOf(colors.tar);
/** One flame that stands on y = 0. */
const createFlame = glow(() =>
  new Kit()
    .cone([0, 0, 0], 0.075, 0.24, 0xff7a1f, undefined, 5)
    .cone([0.03, 0, 0.03], 0.045, 0.16, 0xffd23f, undefined, 5),
);
const FLAMES = 4;
const FLAME_REACH = 0.25;

/** A pot over its fire, with more things next to it. */
export function createCauldron(
  pot: Object3D = createTarPot(),
  ...extras: readonly Object3D[]
): SprayRig {
  const [model, body] = [new Group(), new Group().add(pot)];
  const flames = Array.from({ length: FLAMES }, () => createFlame());
  model.add(createHearth(), body, ...flames, ...extras);
  return {
    model,
    body,
    spouts: { height: 0.76, reach: 0.3 },
    surface: { height: 0.72, reach: 0.19 },
    move: (clock, heat) => {
      flames.forEach((flame, i) => {
        const angle = 0.8 + (i / FLAMES) * 2 * Math.PI;
        const flare = 1 + 0.25 * Math.sin(clock * (9 + i * 2.3) + i * 2);
        flame.position.set(Math.cos(angle) * FLAME_REACH, 0.05, Math.sin(angle) * FLAME_REACH);
        flame.scale.y = (0.75 + 0.55 * heat) * flare;
        flame.rotation.y = clock * (1 + i * 0.4);
      });
    },
  };
}
