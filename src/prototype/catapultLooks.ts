import { MathUtils, Object3D, Vector3 } from 'three';
import { C, Cord, Kit, once } from './kit';
import { carry, group, type ThrowLook, type ThrowPose } from './rig';

const { lerp } = MathUtils;
const sides = [1, -1] as const;

// 1. The village's log catapult.
export const chassis = once(
  () => {
    const kit = new Kit();
    for (const z of sides) {
      kit.log([-0.47, 0.2, z * 0.24], [0.47, 0.2, z * 0.24], 0.06, C.wood, { cap: C.cut });
      kit.log([0.1, 0.2, z * 0.24], [0.1, 0.82, z * 0.2], 0.055, C.wood, { cap: C.cut });
      kit.log([-0.3, 0.24, z * 0.24], [0.08, 0.7, z * 0.21], 0.038, C.darkWood);
      kit.log([0.42, 0.24, z * 0.24], [0.13, 0.7, z * 0.21], 0.038, C.darkWood);
      kit.winding([0.1, 0.62, z * 0.215], [0.1, 0.74, z * 0.21], 0.08, 3);
      kit.cone([0.1, 0.82, z * 0.2], 0.075, 0.13, C.straw, undefined, 6);
      for (const x of [-0.29, 0.29]) {
        // Wheels are slices of a tree.
        kit.log([x, 0.17, z * 0.31], [x, 0.17, z * 0.4], 0.17, C.darkWood, {
          sides: 10,
          cap: C.cut,
        });
        kit.log([x, 0.17, z * 0.39], [x, 0.17, z * 0.408], 0.1, C.darkWood, {
          sides: 9,
          cap: 0xc99c62,
        });
        kit.log([x, 0.17, z * 0.39], [x, 0.17, z * 0.45], 0.04, C.darkWood, { sides: 6 });
      }
    }
    for (const x of [-0.4, 0.4])
      kit.log([x, 0.23, -0.3], [x, 0.23, 0.3], 0.048, C.darkWood, { cap: C.cut });
    kit.log([0.12, 0.76, -0.28], [0.12, 0.76, 0.28], 0.05, C.darkWood, { cap: C.cut });
    kit.log([0.09, 0.76, -0.11], [0.09, 0.76, 0.11], 0.085, C.hide, { sides: 7 });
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
        C.bone,
        5,
      );
    return kit;
  },
  { grounded: true },
);
export const ARM = 0.66;
export const basketArm = once(() => {
  const kit = new Kit().log([0, -0.04, 0], [0, ARM, 0], 0.05, C.paleWood, {
    r2: 0.042,
    cap: C.cut,
  });
  kit.winding([0, 0.3, 0], [0, 0.42, 0], 0.062, 3);
  kit.log([-0.02, ARM - 0.02, 0], [0.02, ARM - 0.02, 0], 0.15, C.wood, { sides: 9 });
  kit.around(1, (k) => k.ring([0.05, ARM - 0.02, 0], 0.15, 0.03, C.rope, [0, Math.PI / 2, 0]));
  kit.ring([0.09, ARM - 0.02, 0], 0.16, 0.026, C.straw, [0, Math.PI / 2, 0]);
  return kit;
});

// 2. One made of a triceratops.
const ribs = once(
  () => {
    const kit = new Kit();
    for (const z of sides) {
      kit.bend(
        [
          [-0.5, 0.1, z * 0.16],
          [0, 0.12, z * 0.3],
          [0.32, 0.14, z * 0.22],
        ],
        () => 0.06,
        C.bone,
        6,
      );
      [-0.3, -0.12, 0.08].forEach((x, i) => {
        kit.bend(
          [
            [x, 0.12, z * 0.27],
            [x + 0.02, 0.34, z * 0.4],
            [x + 0.07, 0.56 + i * 0.06, z * 0.36],
            [x + 0.13, 0.68 + i * 0.07, z * 0.23],
          ],
          (t) => 0.05 - 0.032 * t,
          (t) => (t > 0.82 ? C.boneShade : C.bone),
          5,
        );
      });
      for (const x of [-0.42, 0.18])
        kit.rock([x, 0.07, z * 0.29], 0.14, C.stone, { seed: x * 10 + z, flat: 0.7, moss: 0.78 });
    }
    kit.winding([0, 0.32, -0.22], [0, 0.32, 0.22], 0.08, 6, C.hide);
    kit.log([0.16, 0.76, -0.26], [0.16, 0.76, 0.26], 0.05, C.bone, { cap: C.boneShade });
    kit.log([0.13, 0.76, -0.1], [0.13, 0.76, 0.1], 0.078, C.red);
    return kit;
  },
  { grounded: true },
);
const skull = once(() => {
  const kit = new Kit();
  // The frill, painted like the living one.
  for (let i = 0; i < 9; i++) {
    const [a, b] = [i, i + 1].map((k) => -1.75 + (k / 9) * 3.5) as [number, number];
    const edge = (angle: number, r: number, x: number) =>
      [x, 0.3 + Math.cos(angle) * r, Math.sin(angle) * r] as const;
    const middle = (a + b) / 2;
    kit.leaf(
      edge(middle, 0.06, 0.26),
      edge(middle, 0.36, 0.12),
      [0, -Math.sin(middle), Math.cos(middle)],
      0.21,
      i % 2 ? C.bone : C.boneShade,
      i % 2 ? C.red : C.orange,
      0.3,
    );
    kit.cone(edge(middle, 0.33, 0.135), 0.03, 0.1, C.bone, [middle, 0, 0], 4);
  }
  kit.bend(
    [
      [0.18, 0.31, 0],
      [0.34, 0.31, 0],
      [0.52, 0.22, 0],
      [0.64, 0.13, 0],
    ],
    (t) => 0.145 - 0.085 * t,
    C.bone,
    8,
  );
  for (const z of sides) {
    kit.bend(
      [
        [0.32, 0.4, z * 0.08],
        [0.47, 0.52, z * 0.13],
        [0.68, 0.56, z * 0.14],
      ],
      (t) => 0.045 * (1 - t) + 0.005,
      (t) => (t > 0.6 ? 0xffffff : C.boneShade),
      6,
    );
    kit.ball([0.38, 0.32, z * 0.11], 0.055, C.dark, [1.1, 1, 0.5]);
    kit.ball([0.58, 0.22, z * 0.05], 0.024, C.dark, [1.3, 1, 0.6], 0);
  }
  kit.cone([0.52, 0.27, 0], 0.045, 0.14, C.boneShade, [0, 0, -0.5], 5);
  return kit;
});
const spine = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 7; i++) {
    const y = i * 0.092;
    kit.ball([0, y + 0.03, 0], 0.062, i % 2 ? C.bone : C.boneShade, [1, 0.95, 1], 0);
    kit.cone([-0.03, y + 0.03, 0], 0.035, 0.11, C.bone, [0, 0, 1.4], 4);
  }
  return kit;
});
/** A turtle's shell as the cup, opening upwards. */
const shellCup = once(() =>
  new Kit().lathe(
    [
      [0.02, -0.07],
      [0.12, -0.05],
      [0.18, 0.03],
      [0.16, 0.045],
      [0.02, -0.02],
    ],
    (i, k) => (i > 2 ? 0x5a4a2c : (k + i) % 2 ? 0x6a8a3c : 0x4d6b2e),
    9,
  ),
);

// 3. A tall trebuchet.
export const AXLE = 0.98;
export const tower = once(
  () => {
    const kit = new Kit();
    for (const z of sides) {
      for (const x of sides) {
        kit.log([x * 0.38, 0.08, z * 0.27], [x * 0.03, AXLE + 0.06, z * 0.17], 0.052, C.wood, {
          cap: C.cut,
        });
        kit.rock([x * 0.4, 0.05, z * 0.28], 0.12, C.stone, {
          seed: x * 2 + z + 4,
          flat: 0.7,
          moss: 0.78,
        });
      }
      kit.log([-0.27, 0.42, z * 0.24], [0.27, 0.42, z * 0.24], 0.034, C.darkWood, { cap: C.cut });
      kit.winding([0, AXLE - 0.07, z * 0.175], [0, AXLE + 0.03, z * 0.17], 0.095, 3);
      kit.cone([0, AXLE + 0.06, z * 0.17], 0.08, 0.14, C.straw, undefined, 6);
    }
    for (const x of sides)
      kit.log([x * 0.36, 0.13, -0.32], [x * 0.36, 0.13, 0.32], 0.045, C.darkWood, { cap: C.cut });
    kit.log([0, AXLE, -0.24], [0, AXLE, 0.24], 0.036, C.darkWood, { cap: C.cut });
    // Pennants in the colours of the village.
    kit.log([0.34, 0.13, 0.27], [0.34, 0.8, 0.27], 0.02, C.darkWood, { sides: 5 });
    kit.leaf([0.34, 0.72, 0.27], [0.42, 0.64, 0.54], [0, 1, 0], 0.17, C.red, C.yellow, 0.12);
    return kit;
  },
  { grounded: true },
);
const LONG = 0.66;
export const SHORT = 0.27;
const beam = once(() => {
  const kit = new Kit().log([SHORT + 0.04, 0, 0], [-LONG, 0, 0], 0.058, C.paleWood, {
    r2: 0.03,
    cap: C.cut,
  });
  kit.winding([0.07, 0, 0], [-0.07, 0, 0], 0.075, 3);
  kit.winding([-0.34, 0, 0], [-0.42, 0, 0], 0.054, 2, C.red);
  return kit;
});
const counterweight = once(() => {
  const kit = new Kit();
  for (const z of sides)
    kit.log([0, 0, z * 0.05], [0, -0.14, z * 0.08], 0.016, C.rope, { sides: 4 });
  kit.rock([0, -0.27, 0], 0.2, C.stone, { seed: 8, rough: 0.2, moss: 0.75 });
  kit.ring([0, -0.27, 0], 0.18, 0.02, C.rope, [0, 0, 0]);
  kit.ring([0, -0.27, 0], 0.18, 0.02, C.rope, [0, Math.PI / 2, 0]);
  return kit;
});
const sling = once(() => {
  const kit = new Kit();
  for (const z of sides) kit.log([0, 0, 0], [0, -0.17, z * 0.1], 0.013, C.rope, { sides: 4 });
  return kit.lathe(
    [
      [0.02, -0.29],
      [0.11, -0.25],
      [0.13, -0.19],
    ],
    C.hide,
    7,
  );
});

// 4. A living palm that is bent back.
const mound = once(
  () => {
    const kit = new Kit();
    kit.lathe(
      [
        [0.47, 0],
        [0.4, 0.09],
        [0.2, 0.15],
        [0, 0.17],
      ],
      (i, k) => ((i + k) % 3 ? 0x9a6a41 : 0x85582f),
      11,
    );
    kit.around(8, (k, i) =>
      k.rock([0.4, 0.05, 0], 0.11, i % 2 ? C.stone : C.darkStone, {
        seed: i + 6,
        flat: 0.8,
        moss: 0.72,
      }),
    );
    kit.around(
      6,
      (k, i) => {
        for (const s of sides)
          k.leaf(
            [0.24, 0.12, 0],
            [0.42, 0.25 + 0.05 * (i % 2), s * 0.09],
            [0, 0, 1],
            0.07,
            C.leaf,
            C.leafLight,
            0.2,
          );
      },
      0.3,
    );
    // The stake that holds it down.
    kit.log([-0.48, 0, 0], [-0.55, 0.22, 0], 0.045, C.darkWood, { cap: C.cut });
    return kit;
  },
  { grounded: true },
);
const SEGMENT = 0.155;
const SEGMENTS = 6;
const trunk = once(() =>
  new Kit()
    .log([0, -0.02, 0], [0, SEGMENT, 0], 0.075, 0x9b7044, { r2: 0.095, sides: 8 })
    .log([0, SEGMENT - 0.025, 0], [0, SEGMENT + 0.012, 0], 0.1, 0x6f4a2a, { r2: 0.09, sides: 8 }),
);
const crown = once(() => {
  const kit = new Kit();
  kit.around(8, (k, i) => {
    const droop = 0.1 + 0.07 * (i % 2);
    k.leaf([0.04, 0, 0], [0.27, 0.09, 0], [0, 0, 1], 0.14, C.leaf, C.leafLight, 0.18);
    k.leaf([0.2, 0.08, 0], [0.46, 0.05 - droop, 0], [0, 0, 1], 0.12, C.leafLight, 0x9acb55, 0.18);
  });
  for (const [x, z] of [
    [-0.08, 0.08],
    [-0.1, -0.05],
  ] as const)
    kit.ball([x, -0.05, z], 0.06, 0x5a3a22);
  // A hide holds the stone.
  return kit
    .log([0.03, 0.03, 0], [0.1, 0.03, 0], 0.13, C.hide, { r2: 0.16, sides: 8 })
    .ring([0.1, 0.03, 0], 0.155, 0.02, C.red, [0, Math.PI / 2, 0]);
});

/** An arm that lies back when loaded and stops upright. */
function swingArm(pose: ThrowPose): number {
  return lerp(-0.02, 1.32, pose.draw);
}

export const catapultLooks: readonly ThrowLook[] = [
  {
    name: 'Village mangonel',
    note: 'Logs, rope and tree-slice wheels with straw caps, clearly built by the villagers. Closest to the one today.',
    create: () => {
      const [arm, muzzle] = [group(basketArm()), new Object3D()];
      arm.position.set(0, 0.3, 0);
      muzzle.position.set(0.16, ARM - 0.02, 0);
      arm.add(muzzle);
      const body = group(chassis(), arm);
      return {
        top: group(body),
        muzzle,
        pose(pose) {
          carry(body, pose);
          arm.rotation.z = swingArm(pose);
          muzzle.rotation.z = -arm.rotation.z;
        },
      };
    },
  },
  {
    name: 'Trike bones',
    note: 'A triceratops skull with painted frill in front, ribs as the frame, a spine as the arm. The fiercest one.',
    create: () => {
      const [arm, muzzle, head] = [group(spine()), new Object3D(), group(skull())];
      arm.position.set(-0.02, 0.32, 0);
      const cup = shellCup();
      cup.position.set(0.03, 0.66, 0);
      cup.rotation.z = -Math.PI / 2;
      muzzle.position.set(0.14, 0.66, 0);
      arm.add(cup, muzzle);
      const body = group(ribs(), head, arm);
      return {
        top: group(body),
        muzzle,
        pose(pose, clock) {
          carry(body, pose);
          arm.rotation.z = swingArm(pose);
          muzzle.rotation.z = -arm.rotation.z;
          head.rotation.z = -pose.lean * 0.6 + 0.015 * Math.sin(clock * 2);
        },
      };
    },
  },
  {
    name: 'Tall trebuchet',
    note: 'A mossy boulder drops and a long beam whips a sling over the top. The tallest, with the biggest swing.',
    create: () => {
      const [arm, weight, rope, muzzle] = [
        group(beam()),
        group(counterweight()),
        group(sling()),
        new Object3D(),
      ];
      arm.position.y = AXLE;
      weight.position.x = SHORT;
      rope.position.x = -LONG;
      muzzle.position.y = -0.17;
      rope.add(muzzle);
      arm.add(weight, rope);
      const body = group(tower(), arm);
      return {
        top: group(body),
        muzzle,
        pose(pose) {
          carry(body, pose);
          const angle = lerp(-1.3, 0.78, pose.draw);
          arm.rotation.z = angle;
          weight.rotation.z = -angle + pose.lean * 1.5;
          rope.rotation.z = lerp(-2.7, 0, MathUtils.clamp(pose.draw * 1.6, 0, 1)) - angle;
          muzzle.rotation.z = -rope.rotation.z - angle;
        },
      };
    },
  },
  {
    name: 'Bent palm',
    note: 'A living palm is roped down to a stake and whips upright. Every bit of it bends. The most jungle-like.',
    create: () => {
      const joints: Object3D[] = [];
      const body = group(mound());
      let parent: Object3D = body;
      for (let i = 0; i < SEGMENTS; i++) {
        const joint = group(trunk());
        joint.position.set(0, i ? SEGMENT : 0.13, 0);
        joint.scale.set(1, 1, 1);
        parent.add(joint);
        joints.push(joint);
        parent = joint;
      }
      const [top, muzzle] = [group(crown()), new Object3D()];
      top.position.y = SEGMENT;
      top.scale.setScalar(1.3);
      muzzle.position.set(0.17, 0.04, 0);
      // Undoes the scale of the crown, so that the stone is as large as elsewhere.
      const holder = new Object3D();
      holder.scale.setScalar(1 / 1.3);
      holder.position.copy(muzzle.position);
      muzzle.position.set(0, 0, 0);
      holder.add(muzzle);
      top.add(holder);
      parent.add(top);
      const rope = new Cord(0.018, C.rope);
      body.add(rope);
      const [from, to] = [new Vector3(), new Vector3(-0.54, 0.19, 0)];
      return {
        top: group(body),
        muzzle,
        pose(pose) {
          carry(body, pose);
          let [angle, x, y] = [0, 0, 0.13];
          for (const [i, joint] of joints.entries()) {
            // It bends most in the middle.
            joint.rotation.z = lerp(-0.07, 0.27, pose.draw) * (i === 0 ? 0.5 : 1.1);
            angle += joint.rotation.z;
            x -= Math.sin(angle) * SEGMENT;
            y += Math.cos(angle) * SEGMENT;
          }
          muzzle.rotation.z = -angle;
          from.set(x, y, 0);
          rope.visible = pose.draw > 0.35;
          rope.span(from, to);
        },
      };
    },
  },
];
