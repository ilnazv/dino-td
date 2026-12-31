import { AdditiveBlending, Group, Sprite, SpriteMaterial } from 'three';
import { createAimingArm } from '../../towers/hunter';
import { colors, glow, Kit, once } from '../../towers/kit';

import { softDot } from '../violetEyes';

const SIDES = [-1, 1];
const BONE = 0xe9d9ba;
const ROOT = 0x392946;
const DARK = 0x180d24;
const { teal, skin, yellow } = colors;

/** His robe and crown are the same in the firelight and between the ribs. */
const robe = once(() => {
  const k = new Kit();
  k.lathe(
    [
      [0.21, 0.06],
      [0.2, 0.12],
      [0.13, 0.46],
      [0.04, 0.5],
    ],
    (i, j) => (i === 0 ? yellow : j % 3 ? teal : 0x216d84),
  );
  k.ring([0, 0.29, 0], 0.177, 0.016, colors.rope);
  for (const z of SIDES) {
    k.ball([0.04, 0.045, z * 0.08], 0.06, colors.hide, [1.4, 0.8, 1]);
    k.leaf([-0.04, 0.4, z * 0.08], [-0.22, 0.21, z * 0.21], [0, 1, 0], 0.1, colors.orange, yellow);
  }
  return k;
});

function face(asleep: boolean) {
  const k = new Kit().ball([0, 0, 0], 0.16, skin).ball([-0.06, 0.06, 0], 0.166, 0x46232a);
  k.ball([0.16, -0.03, 0], 0.027, 0xb5744a);
  for (const z of SIDES) {
    if (asleep) k.log([0.151, 0, z * 0.03], [0.132, -0.01, z * 0.095], 0.011, DARK);
    else k.eye([0.14, 0, z * 0.06], 0.036, 0xffffff);
    k.box([0.015, 0.016, 0.055], [0.133, -0.053, z * 0.075], teal, [0, -z * 0.5, 0]);
    k.log([0, 0.1, z * 0.1], [-0.04, 0.31, z * 0.18], 0.015, colors.wood);
    for (const y of [0.22, 0.3])
      k.leaf(
        [-0.03, y, z * 0.16],
        [0.04, y + 0.07, z * (y === 0.3 ? 0.12 : 0.26)],
        [0.7, -1, 0],
        0.07,
        0x7fb24a,
        0xd3f66d,
      );
  }
  return k;
}
const sleeping = once(() => face(true));
const awake = once(() => face(false));

export class Friend {
  readonly arm = createAimingArm();
  readonly head;
  readonly model = new Group();
  constructor(asleep: boolean) {
    this.head = asleep ? sleeping() : awake();
    this.head.position.set(0.01, 0.59, 0);
    this.head.rotation.z = asleep ? -0.18 : 0;
    const left = createAimingArm();
    left.position.set(0, 0.4, 0.14);
    left.rotation.z = -1.24;
    this.arm.position.set(0, 0.4, -0.14);
    this.arm.rotation.z = -1.24;
    this.model.add(robe(), this.head, left, this.arm);
  }
}

/** Adapted from the skull in the story prototype. */
const skull = once(() => {
  const k = new Kit().ball([-0.1, 0.08, 0], 0.28, BONE, [1, 0.88, 1.15]);
  k.bend(
    [
      [0, 0.05, 0],
      [0.26, 0, 0],
      [0.53, -0.06, 0],
    ],
    (t) => 0.2 - t * 0.08,
    BONE,
    8,
  );
  for (const z of SIDES) {
    k.ball([0.1, 0.12, z * 0.2], 0.11, DARK, [1, 0.86, 0.8]);
    k.ball([0.534, 0.019, z * 0.052], 0.034, DARK);
    for (let i = 0; i < 6; i++)
      k.cone(
        [0.17 + i * 0.07, -0.09 - i * 0.013, z * (0.15 - i * 0.015)],
        0.033,
        0.12 - (i % 2) * 0.04,
        BONE,
        [Math.PI, 0, 0],
      );
    k.bend(
      [
        [-0.15, 0.23, z * 0.14],
        [-0.3, 0.4, z * 0.38],
        [-0.24, 0.7, z * 0.48],
        [-0.1, 0.9, z * 0.38],
      ],
      (t) => 0.085 - 0.08 * t,
      (t) => (t > 0.6 ? BONE : ROOT),
    );
  }
  for (let i = -3; i <= 3; i++)
    k.leaf(
      [-0.24, 0.22, i * 0.05],
      [-0.53, 0.8 - i * i * 0.02, i * 0.22],
      [0, -i * 0.4, 1],
      0.18,
      ROOT,
      i % 2 ? 0xb04cff : teal,
    );
  return k;
});
const eyes = glow(() =>
  new Kit().ball([0.19, 0.12, 0.2], 0.042, 0xe492ff).ball([0.19, 0.12, -0.2], 0.042, 0xe492ff),
);
export function halo(color: number, size: number) {
  const light = new Sprite(
    new SpriteMaterial({ map: softDot(), color, blending: AdditiveBlending, depthWrite: false }),
  );
  light.scale.setScalar(size);
  return light;
}
export function mask() {
  const model = new Group().add(skull(), eyes());
  for (const z of SIDES) {
    const light = halo(0xae43ff, 0.61);
    light.position.set(0.26, 0.12, z * 0.22);
    model.add(light);
  }
  return model;
}

const cage = once(() => {
  const k = new Kit().log([-0.38, 0, 0], [-0.38, 2.1, 0], 0.15, ROOT);
  for (const z of SIDES) {
    for (let i = 0; i < 5; i++) {
      const y = 0.82 + i * 0.21;
      const w = z * (0.35 + 0.1 * Math.sin(i * 0.8));
      k.bend(
        [
          [-0.4, y, 0],
          [-0.18, y + 0.1, w],
          [0.18, y, w],
          [0.34, y - 0.08, w * 0.59],
        ],
        (t) => 0.065 - t * 0.04,
        (t) => (t > 0.45 ? BONE : ROOT),
      );
    }
    k.bend(
      [
        [-0.31, 1.72, 0],
        [-0.12, 1.73, z * 0.55],
        [0, 1.12, z * 0.85],
        [0.36, 0.75, z * 0.86],
      ],
      (t) => 0.19 - 0.1 * t,
      ROOT,
    );
    for (let i = -1; i <= 1; i++)
      k.bend(
        [
          [0.31, 0.79, z * 0.85],
          [0.54, 0.72, z * 0.85 + i * 0.1],
          [0.54, 0.56, z * 0.84 + i * 0.12],
        ],
        (t) => 0.052 - t * 0.048,
        BONE,
      );
  }
  k.around(10, (part, i) =>
    part.leaf([0.2, 0.95, 0], [0.52, -0.1 + (i % 3) * 0.12, 0], [0, 0, 1], 0.35, ROOT, DARK),
  );
  return k;
});

export function shell() {
  const head = mask();
  head.position.set(0, 2, 0);
  const sleeper = new Friend(true);
  sleeper.model.position.set(0.04, 0.81, 0);
  return new Group().add(head, cage(), sleeper.model);
}

/** A familiar round hut, made entirely of bones. */
export const hut = once(() => {
  const k = new Kit().cone([0, 0.85, 0], 1, 0.94, ROOT);
  k.log([0, 0, 0], [0, 0.91, 0], 0.64, DARK);
  k.around(18, (part, i) => {
    if (i > 1 && i < 17) part.log([0.72, 0, 0], [0.7, 0.95, 0], 0.112, BONE);
    part.bend(
      [
        [0, 1.79, 0],
        [0.55, 1.51, 0],
        [1, 0.83, 0],
      ],
      (t) => 0.05 + 0.06 * t,
      i % 2 ? BONE : 0xab987b,
    );
  });
  for (const z of SIDES)
    k.bend(
      [
        [0.8, 0, z * 0.4],
        [0.86, 0.65, z * 0.35],
        [0.92, 0.93, 0],
      ],
      () => 0.075,
      BONE,
    );
  k.log([0, 1.4, -0.12], [0, 2, 0.26], 0.065, BONE).log([0, 1.4, 0.12], [0, 2, -0.26], 0.065, BONE);
  return k;
});
