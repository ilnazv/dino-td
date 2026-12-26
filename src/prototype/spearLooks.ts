import { MathUtils, Object3D, Vector3 } from 'three';
import { C, Cord, Kit, once, type T3 } from './kit';
import { carry, group, type ThrowLook } from './rig';

const { lerp } = MathUtils;
const sides = [1, -1] as const;

// 1. A hunter on a lookout.
export const PLATFORM = 0.7;
export const lookout = once(
  () => {
    const kit = new Kit();
    for (const x of sides) {
      for (const z of sides) {
        kit.log([x * 0.36, 0, z * 0.36], [x * 0.27, PLATFORM, z * 0.27], 0.06, C.wood, {
          cap: C.cut,
        });
        kit.rock([x * 0.37, 0.04, z * 0.37], 0.12, C.stone, {
          seed: x + 3 * z + 5,
          flat: 0.7,
          moss: 0.8,
        });
        kit.winding([x * 0.3, 0.5, z * 0.3], [x * 0.285, 0.6, z * 0.285], 0.078, 3);
      }
      kit.log([x * 0.34, 0.12, -0.34], [x * 0.29, 0.6, 0.3], 0.032, C.darkWood);
      kit.log([-0.34, 0.12, x * 0.34], [0.3, 0.6, x * 0.29], 0.032, C.darkWood);
    }
    for (let i = 0; i < 6; i++) {
      const z = -0.36 + i * 0.144;
      const color = [C.wood, C.paleWood, 0x9b6a3d][i % 3] ?? C.wood;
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
      kit.log([x, PLATFORM, z], [x, PLATFORM + 0.24, z], 0.034, C.darkWood, { sides: 5 });
      kit.cone([x, PLATFORM + 0.24, z], 0.045, 0.08, C.straw, undefined, 5);
    }
    kit.log([-0.38, PLATFORM + 0.16, -0.4], [-0.38, PLATFORM + 0.16, 0.42], 0.022, C.darkWood);
    kit.log([-0.4, PLATFORM + 0.16, -0.38], [0.42, PLATFORM + 0.16, -0.38], 0.022, C.darkWood);
    // A painted hide hangs down in front.
    kit.box([0.03, 0.34, 0.34], [0.37, 0.5, 0], C.hide, [0, 0, 0.1]);
    kit.box([0.035, 0.05, 0.34], [0.355, 0.36, 0], C.red, [0, 0, 0.1]);
    kit.eye([0.4, 0.52, 0], 0.07);
    return kit;
  },
  { grounded: true },
);
export const hunterBody = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    kit.log([0, 0.03, z * 0.075], [0, 0.2, z * 0.06], 0.045, C.skin);
    kit.ball([0.035, 0.03, z * 0.08], 0.055, C.darkWood, [1.4, 0.7, 1], 0);
  }
  kit.lathe(
    [
      [0.19, 0.15],
      [0.17, 0.27],
      [0.135, 0.43],
      [0.06, 0.48],
    ],
    (i, k) => ((i * 5 + k * 3) % 7 === 0 ? C.dark : C.orange),
    11,
  );
  kit.lathe(
    [
      [0, 0.17],
      [0.19, 0.15],
    ],
    C.dark,
    11,
  );
  kit.ring([0, 0.27, 0], 0.168, 0.022, C.darkWood);
  kit.box([0.03, 0.06, 0.06], [0.185, 0.27, 0], C.bone);
  kit.around(7, (tooth) =>
    tooth.cone([0.115, 0.46, 0], 0.02, 0.06, C.bone, [0, 0, Math.PI - 0.3], 4),
  );
  return kit;
});
export const hunterHead = once(() => {
  const kit = new Kit().ball([0, 0.13, 0], 0.15, C.skin, [1, 0.95, 1]);
  kit.ball([-0.045, 0.18, 0], 0.152, C.dark, [1, 0.88, 1.03]);
  for (const [x, y, z] of [
    [-0.14, 0.05, 0.08],
    [-0.15, 0.04, -0.07],
    [-0.02, 0.31, 0.02],
    [-0.1, 0.3, -0.06],
  ] as const) {
    kit.rock([x, y, z], 0.058, C.dark, { seed: x * 90, fine: 0 });
  }
  kit.add(
    new Kit().ring([0, 0, 0], 0.158, 0.022, C.red).build(),
    C.red,
    [-0.01, 0.185, 0],
    [0, 0, 0.12],
  );
  for (const z of sides) kit.eye([0.128, 0.13, z * 0.06], 0.036, 0xffffff);
  kit.ball([0.155, 0.09, 0], 0.03, 0xb5744a, [1, 1, 1], 0);
  kit.leaf([-0.12, 0.22, 0.06], [-0.26, 0.5, 0.1], [0, 0.3, 1], 0.09, C.teal, C.cream);
  kit.leaf([-0.12, 0.22, -0.03], [-0.32, 0.42, -0.06], [0, 0.3, 1], 0.08, C.red, C.yellow);
  return kit;
});
export const throwingArm = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 0.22, 0], 0.042, C.skin, { r2: 0.036 })
    .ring([0, 0.16, 0], 0.042, 0.015, C.bone)
    .ball([0, 0.24, 0], 0.05, C.skin, [1, 1, 1], 0),
);
export const aimingArm = once(() =>
  new Kit()
    .log([0, 0, 0], [0.2, 0.03, -0.03], 0.042, C.skin, { r2: 0.034 })
    .ball([0.22, 0.035, -0.035], 0.046, C.skin, [1, 1, 1], 0),
);

// 2. A crossbow made of a dino's bones.
export const cairn = once(
  () => {
    const kit = new Kit();
    kit.around(7, (k, i) =>
      k.rock([0.3, 0.1, 0], 0.17, i % 3 ? C.stone : C.darkStone, {
        seed: i + 1,
        flat: 0.85,
        moss: 0.78,
      }),
    );
    kit.around(
      5,
      (k, i) =>
        k.rock([0.18, 0.31, 0], 0.16, i % 2 ? C.stone : 0xa8a39a, {
          seed: i + 11,
          flat: 0.8,
          moss: 0.8,
        }),
      0.4,
    );
    kit.log([0, 0.2, 0], [0, 0.62, 0], 0.11, C.wood, { cap: C.cut });
    kit.winding([0, 0.44, 0], [0, 0.56, 0], 0.13, 3);
    kit.around(
      3,
      (k) =>
        k.bend(
          [
            [0.3, 0.06, 0],
            [0.47, 0.17, 0],
            [0.45, 0.4, 0],
          ],
          (t) => 0.055 * (1 - t) + 0.006,
          C.bone,
        ),
      0.8,
    );
    return kit;
  },
  { grounded: true },
);
const STOCK = 0.74;
const crossbow = once(() => {
  const kit = new Kit();
  kit.box([0.86, 0.09, 0.13], [-0.03, STOCK - 0.07, 0], C.wood);
  kit.box([0.8, 0.03, 0.05], [-0.03, STOCK - 0.02, 0], C.darkWood);
  // Vertebrae along the side.
  for (let i = 0; i < 6; i++) {
    for (const z of sides)
      kit.cone(
        [-0.36 + i * 0.1, STOCK - 0.07, z * 0.06],
        0.036,
        0.075,
        C.bone,
        [z * 1.75, 0, 0],
        4,
      );
  }
  // A raptor's skull on the front.
  kit.bend(
    [
      [0.18, STOCK + 0.0, 0],
      [0.32, STOCK + 0.0, 0],
      [0.55, STOCK - 0.07, 0],
    ],
    (t) => 0.125 - 0.07 * t,
    C.bone,
    7,
  );
  for (const z of sides) {
    kit.ball([0.33, STOCK + 0.045, z * 0.085], 0.045, C.dark, [1.2, 0.9, 0.5]);
    kit.ball([0.53, STOCK - 0.03, z * 0.04], 0.016, C.dark, [1, 1, 1], 0);
    for (let i = 0; i < 4; i++)
      kit.cone(
        [0.38 + i * 0.05, STOCK - 0.09, z * 0.055],
        0.018,
        0.07,
        0xffffff,
        [Math.PI, 0, 0],
        4,
      );
  }
  kit.winding([0.1, STOCK - 0.06, 0], [0.2, STOCK - 0.06, 0], 0.105, 3);
  kit.leaf([-0.42, STOCK - 0.05, 0], [-0.62, STOCK + 0.12, 0.05], [0, 0, 1], 0.1, C.red, C.yellow);
  kit.leaf([-0.42, STOCK - 0.05, 0], [-0.6, STOCK + 0.02, -0.1], [0, 0, 1], 0.09, C.teal, C.cream);
  return kit;
});
const LIMB_TIP: T3 = [-0.12, 0.02, 0.46];
const limb = (z: number) =>
  once(() =>
    new Kit()
      .bend(
        [
          [0, 0, 0],
          [0.09, 0.02, z * 0.17],
          [0.04, 0.03, z * 0.34],
          [LIMB_TIP[0], LIMB_TIP[1], z * LIMB_TIP[2]],
        ],
        (t) => 0.056 - 0.036 * t,
        (t) => (t > 0.3 && t < 0.42 ? C.red : t > 0.6 && t < 0.7 ? C.red : C.bone),
      )
      .winding([0.02, 0.0, z * 0.05], [0.05, 0.01, z * 0.12], 0.064, 2),
  );
const limbs = [limb(1), limb(-1)] as const;

// 3. A totem that spits.
const totem = once(
  () => {
    const kit = new Kit();
    kit.around(6, (k, i) =>
      k.rock([0.32, 0.05, 0], 0.13, C.stone, { seed: i + 4, flat: 0.75, moss: 0.75 }),
    );
    kit.log([0, 0, 0], [0, 0.46, 0], 0.28, C.wood, { r2: 0.26, sides: 8, cap: C.cut });
    kit.log([0, 0.45, 0], [0, 0.82, 0], 0.24, 0x9b6a3d, { r2: 0.22, sides: 8, cap: C.cut });
    for (const y of [0.45, 0.82]) kit.ring([0, y, 0], 0.235, 0.028, C.rope);
    // Faces on every side, so that one always shows.
    kit.around(4, (k) => {
      for (const z of sides) {
        k.box([0.05, 0.05, 0.13], [0.27, 0.375, z * 0.085], C.red, [z * -0.35, 0, 0]);
        k.eye([0.255, 0.3, z * 0.085], 0.048);
      }
      k.box([0.05, 0.13, 0.25], [0.255, 0.15, 0], C.dark);
      for (let i = 0; i < 4; i++) {
        k.cone([0.275, 0.21, -0.09 + i * 0.06], 0.03, 0.06, C.bone, [Math.PI, 0, 0], 4);
        k.cone([0.275, 0.09, -0.09 + i * 0.06], 0.03, 0.05, C.bone, undefined, 4);
      }
    });
    kit.around(4, (k) => {
      for (const z of sides) {
        k.ball([0.2, 0.68, z * 0.075], 0.065, C.teal, [0.5, 1, 1]);
        k.ball([0.225, 0.68, z * 0.075], 0.036, C.cream, [0.5, 1, 1]);
        k.ball([0.24, 0.68, z * 0.075], 0.018, C.dark, [0.6, 1, 1], 0);
      }
      k.cone([0.22, 0.56, 0], 0.045, 0.13, C.orange, [0, 0, -1.9], 4);
    });
    return kit;
  },
  { grounded: true },
);
const wing = (z: number) =>
  once(() => {
    const kit = new Kit();
    const colors = [C.red, C.orange, C.teal, C.blue];
    for (let i = 0; i < 4; i++) {
      kit.leaf(
        [0.03 - i * 0.03, 0, 0],
        [-0.06 - i * 0.07, 0.2 - i * 0.09, z * (0.36 - i * 0.03)],
        [1, 0.4, 0],
        0.13,
        colors[i] ?? 0,
        C.cream,
        0.25,
      );
    }
    return kit;
  });
const wings = [wing(1), wing(-1)] as const;
const birdHead = once(() => {
  const kit = new Kit();
  kit.bend(
    [
      [-0.1, 0, 0],
      [-0.07, 0.13, 0],
      [0.03, 0.22, 0],
      [0.12, 0.2, 0],
    ],
    (t) => 0.17 - 0.03 * t,
    (t) => (t < 0.35 ? C.orange : C.red),
    8,
  );
  // The upper half of a hooked beak.
  kit.bend(
    [
      [0.14, 0.215, 0],
      [0.28, 0.225, 0],
      [0.4, 0.17, 0],
      [0.43, 0.08, 0],
    ],
    (t) => 0.095 * (1 - t) + 0.01,
    (t) => (t > 0.7 ? C.dark : C.yellow),
    6,
  );
  for (const z of sides) {
    kit.ball([0.1, 0.27, z * 0.1], 0.075, C.cream, [1, 1, 0.6]);
    kit.eye([0.115, 0.275, z * 0.128], 0.052, C.yellow, z * 1.1);
  }
  for (let i = 0; i < 4; i++) {
    kit.leaf(
      [0.03 - i * 0.045, 0.32 - i * 0.03, 0],
      [-0.08 - i * 0.09, 0.56 - i * 0.09, 0],
      [0.7, 0.4, 0],
      0.1,
      [C.teal, C.blue][i % 2] ?? 0,
      C.cream,
      0.35,
    );
  }
  return kit;
});
const birdJaw = once(() =>
  new Kit()
    .bend(
      [
        [0, 0, 0],
        [0.12, -0.015, 0],
        [0.23, 0.01, 0],
      ],
      (t) => 0.065 * (1 - t) + 0.008,
      0xd9a02f,
      5,
    )
    .box([0.13, 0.015, 0.05], [0.08, 0.035, 0], 0xc94b5a),
);

// 4. A slingshot grown from a stump.
const stump = once(
  () => {
    const kit = new Kit();
    kit.lathe(
      [
        [0.36, 0],
        [0.29, 0.12],
        [0.25, 0.3],
        [0.26, 0.5],
        [0.24, 0.52],
      ],
      (i, k) => ((k + i) % 3 ? 0x7a5232 : 0x6c472b),
      10,
    );
    kit
      .disc([0, 0.52, 0], 0.24, C.cut, 10)
      .disc([0, 0.525, 0], 0.16, 0xc99c62, 9)
      .disc([0, 0.53, 0], 0.08, 0xb0824c, 7);
    kit.around(6, (k, i) =>
      k.bend(
        [
          [0.22, 0.16, 0],
          [0.36, 0.06, 0.02],
          [0.47 - (i % 2) * 0.05, 0, 0.05],
        ],
        (t) => 0.075 * (1 - t) + 0.012,
        0x6c472b,
        5,
      ),
    );
    kit.around(
      5,
      (k, i) =>
        k.rock([0.27, 0.12 + (i % 3) * 0.1, 0], 0.085, C.moss, { seed: i + 2, flat: 0.8, fine: 0 }),
      0.5,
    );
    for (const [x, y, z, s] of [
      [0.27, 0.22, 0.13, 1],
      [0.33, 0.13, 0.05, 0.7],
      [0.06, 0.2, 0.31, 0.85],
    ] as const) {
      kit.log([x, y, z], [x + 0.03, y + 0.08 * s, z + 0.03], 0.02 * s, C.cream, { sides: 5 });
      kit.cone([x + 0.03, y + 0.07 * s, z + 0.03], 0.07 * s, 0.06 * s, C.red, undefined, 7);
    }
    return kit;
  },
  { grounded: true },
);
const FORK_TIP: T3 = [0.06, 1.24, 0.3];
const fork = once(() => {
  const kit = new Kit();
  kit.bend(
    [
      [0, 0.48, 0],
      [0.02, 0.62, 0],
      [0.02, 0.78, 0],
    ],
    (t) => 0.095 - 0.02 * t,
    C.wood,
    7,
  );
  for (const z of sides) {
    kit.bend(
      [
        [0.02, 0.74, 0],
        [0.05, 0.9, z * 0.17],
        [0.07, 1.1, z * 0.28],
        [FORK_TIP[0], FORK_TIP[1] + 0.06, z * FORK_TIP[2]],
      ],
      (t) => 0.07 - 0.025 * t,
      C.wood,
      6,
    );
    kit.winding([0.07, 1.16, z * 0.29], [0.06, 1.26, z * 0.3], 0.062, 3);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI;
      kit.leaf(
        [0.06, 1.29, z * 0.3],
        [0.06 + 0.27 * Math.cos(a), 1.31 + 0.1 * (i % 2), z * 0.3 + 0.27 * Math.sin(a)],
        [-Math.sin(a), 0, Math.cos(a)],
        0.13,
        C.leaf,
        C.leafLight,
        0.25,
      );
    }
  }
  kit.winding([0.02, 0.62, 0], [0.02, 0.74, 0], 0.1, 4);
  // A carved face, so that one sees where it aims.
  for (const z of sides) kit.eye([0.085, 0.86, z * 0.075], 0.05, C.yellow, z * 0.3);
  return kit;
});
const pouch = once(() =>
  new Kit()
    .box([0.06, 0.1, 0.12], [-0.02, 0, 0], C.hide)
    .box([0.065, 0.03, 0.125], [-0.02, 0, 0], C.red),
);

export const spearLooks: readonly ThrowLook[] = [
  {
    name: "Hunter's lookout",
    note: 'A hunter from the village stands on a wooden lookout and throws by hand. Fits the huts and the fence.',
    create: () => {
      const [head, arm, aim, muzzle] = [
        group(hunterHead()),
        group(throwingArm()),
        group(aimingArm()),
        new Object3D(),
      ];
      head.position.set(0.01, 0.47, 0);
      arm.position.set(0, 0.41, 0.16);
      // Held away from the head, so that the spear can be seen.
      aim.position.set(0, 0.4, -0.14);
      muzzle.position.set(0.06, 0.27, 0.02);
      arm.add(muzzle);
      const body = group(hunterBody(), head, arm, aim);
      const man = group(body);
      man.scale.setScalar(1.12);
      man.position.y = PLATFORM + 0.03;
      return {
        still: lookout(),
        top: man,
        muzzle,
        pose(pose, clock) {
          carry(body, pose);
          const angle = lerp(-1.15, 0.95, pose.draw);
          arm.rotation.set(0.5, 0, angle, 'ZXY');
          muzzle.rotation.z = -angle + pose.lean;
          aim.rotation.z = lerp(-1.1, 0.12, pose.draw);
          head.rotation.set(
            0.05 * Math.sin(clock * 1.3),
            0.12 * Math.sin(clock * 0.9),
            pose.lean * 0.7,
          );
        },
      };
    },
  },
  {
    name: 'Bone ballista',
    note: 'A crossbow of tusks with a raptor skull in front, on a mossy cairn. Reads most clearly as a weapon.',
    create: () => {
      const muzzle = new Object3D();
      const tips = [1, -1].map((z) => new Vector3(LIMB_TIP[0], LIMB_TIP[1], z * LIMB_TIP[2]));
      const bows = limbs.map((make) => group(make()));
      const strings = [new Cord(0.013, C.rope), new Cord(0.013, C.rope)];
      const body = group(crossbow(), ...bows, ...strings, muzzle);
      const nock = new Vector3();
      return {
        still: cairn(),
        top: body,
        muzzle,
        pose(pose) {
          carry(body, pose);
          nock.set(lerp(0.12, -0.36, pose.draw), STOCK + 0.03, 0);
          bows.forEach((bow, i) => {
            const z = sides[i] ?? 1;
            bow.position.set(0.16, STOCK, z * 0.04);
            bow.rotation.y = -z * 0.42 * pose.draw;
            const tip = (tips[i] as Vector3).clone().applyEuler(bow.rotation).add(bow.position);
            strings[i]?.span(tip, nock);
          });
          muzzle.position.set(nock.x + 0.36, STOCK + 0.04, 0);
        },
      };
    },
  },
  {
    name: 'Spitting totem',
    note: 'A painted totem pole. The bird on top turns, flaps and spits spears from its beak. The brightest one.',
    create: () => {
      const [jaw, muzzle] = [group(birdJaw()), new Object3D()];
      jaw.position.set(0.1, 0.14, 0);
      const head = group(birdHead(), jaw, muzzle);
      const flaps = wings.map((make) => group(make()));
      const body = group(head, ...flaps);
      return {
        still: totem(),
        top: group(body),
        muzzle,
        pose(pose, clock) {
          carry(body, pose, 0.84);
          head.position.x = 0.1 - 0.17 * pose.draw;
          head.rotation.z = 0.14 * pose.draw;
          jaw.rotation.z = -0.12 - 0.75 * Math.max(0, 1 - pose.draw);
          muzzle.position.set(0.34, 0.165, 0);
          flaps.forEach((flap, i) => {
            const z = sides[i] ?? 1;
            flap.position.set(-0.08, 0.07, z * 0.11);
            flap.rotation.x = z * (0.35 - 0.95 * (1 - pose.draw) + 0.06 * Math.sin(clock * 2.5));
          });
        },
      };
    },
  },
  {
    name: 'Slingshot stump',
    note: 'A living tree stump with a leafy fork and a stretched vine. Blends into the jungle, with a clear pull and snap.',
    create: () => {
      const [pocket, muzzle] = [pouch(), new Object3D()];
      const vines = [new Cord(0.022, 0x5f8f3a), new Cord(0.022, 0x5f8f3a)];
      const body = group(fork(), pocket, ...vines, muzzle);
      const top = group(body);
      return {
        still: stump(),
        top,
        muzzle,
        pose(pose) {
          carry(body, pose);
          const x = lerp(0.24, -0.36, pose.draw);
          const y = lerp(1.2, 1.02, pose.draw);
          pocket.position.set(x, y, 0);
          vines.forEach((vine, i) => {
            const z = sides[i] ?? 1;
            vine.span(
              new Vector3(FORK_TIP[0], FORK_TIP[1] - 0.03, z * FORK_TIP[2]),
              new Vector3(x, y, z * 0.05),
            );
          });
          muzzle.position.set(x + 0.32, y + 0.03, 0);
        },
      };
    },
  },
];
