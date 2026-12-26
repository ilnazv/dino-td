import { Group, type Object3D, Vector3 } from 'three';
import type { TowerModel } from '../render/tower';
import { C, glow, Kit, once } from './kit';
import type { TarMove, TarPose } from './moves';
import { group } from './rig';
import { Bubbles, type Spray, type SprayOption } from './sprays';

const sides = [1, -1] as const;

export interface TarRig {
  readonly model: Object3D;
  /** Where tar comes out, in the tower's own coordinates before it spins. */
  readonly spouts: readonly Vector3[];
  readonly surface: { readonly at: Vector3; readonly reach: number; readonly parent: Object3D };
  pose(pose: TarPose, clock: number, power: number): void;
}
export interface TarLook {
  readonly name: string;
  readonly note: string;
  readonly create: () => TarRig;
}

export const fourSpouts = (reach: number, height: number, turn = Math.PI / 4) =>
  [0, 1, 2, 3].map((i) => {
    const angle = turn + (i * Math.PI) / 2;
    return new Vector3(Math.cos(angle) * reach, height, Math.sin(angle) * reach);
  });

/** Tar running down the outside of something round. */
export function runs(
  kit: Kit,
  from: number,
  length: number,
  radius: (y: number) => number,
  count: number,
  color: number = C.tar,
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

export function squash(body: Object3D, pose: TarPose, clock: number): void {
  const wide = 1 / Math.sqrt(pose.squash);
  body.scale.set(wide, pose.squash, wide);
  body.rotation.set(pose.tilt * Math.sin(clock * 11), 0, pose.tilt * Math.cos(clock * 13));
}

// 1. A cauldron over a fire.
export const hearth = once(
  () => {
    const kit = new Kit().disc([0, 0.012, 0], 0.4, 0x4d4038, 11);
    kit.around(9, (k, i) =>
      k.rock([0.39, 0.055, 0], 0.115, i % 3 ? C.stone : C.darkStone, {
        seed: i + 2,
        flat: 0.8,
        moss: 0.8,
      }),
    );
    kit.around(
      4,
      (k) => k.log([0.05, 0.1, 0], [0.32, 0.04, 0.04], 0.045, C.darkWood, { cap: 0xe8842f }),
      0.3,
    );
    // Forked posts hold it up.
    for (const x of sides) {
      kit.log([x * 0.46, 0, 0], [x * 0.43, 0.62, 0], 0.05, C.wood, { cap: C.cut });
      for (const z of sides)
        kit.log([x * 0.43, 0.6, 0], [x * 0.44, 0.76, z * 0.08], 0.034, C.wood, { cap: C.cut });
      kit.winding([x * 0.435, 0.5, 0], [x * 0.43, 0.6, 0], 0.064, 3);
    }
    return kit;
  },
  { grounded: true },
);
/** A pot with another liquid in it. */
export const cauldronOf = (liquid: number) =>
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
        i === 3 && k % 2 ? C.yellow : i >= 5 ? 0xe0935a : (i + k) % 4 ? C.copper : 0xb0673a,
      12,
    );
    kit.disc([0, 0.715, 0], 0.3, liquid, 12);
    for (const x of sides) kit.ring([x * 0.38, 0.62, 0], 0.065, 0.022, 0x8a4f2a, [0, 0, 0]);
    runs(kit, 0.75, 0.32, (y) => (y > 0.7 ? 0.335 : y > 0.6 ? 0.315 : 0.345), 5, liquid);
    return kit;
  });
const cauldron = cauldronOf(C.tar);
export const flame = glow(() =>
  new Kit()
    .cone([0, 0, 0], 0.075, 0.24, 0xff7a1f, undefined, 5)
    .cone([0.03, 0, 0.03], 0.045, 0.16, 0xffd23f, undefined, 5),
);

// 2. A little tar volcano.
export const cone = once(
  () => {
    const kit = new Kit();
    const colors = [0x8c7568, 0x7a6459, 0x97806f];
    const rough = (i: number, k: number) => colors[(i * 2 + k * 3) % 3] ?? 0;
    kit.lathe(
      [
        [0.47, 0],
        [0.4, 0.14],
        [0.3, 0.36],
        [0.22, 0.58],
        [0.19, 0.68],
        [0.14, 0.66],
      ],
      rough,
      9,
    );
    kit.disc([0, 0.645, 0], 0.16, C.tar, 9);
    kit.around(
      7,
      (k, i) =>
        k.rock([0.4, 0.06, 0], 0.13, i % 2 ? 0x8c7568 : C.stone, {
          seed: i + 3,
          flat: 0.85,
          moss: 0.75,
        }),
      0.2,
    );
    kit.around(6, (k, i) =>
      k.rock([0.185, 0.67, 0], 0.075, colors[i % 3] ?? 0, { seed: i + 9, fine: 0 }),
    );
    runs(kit, 0.7, 0.55, (y) => 0.2 + (0.7 - y) * 0.36, 5);
    kit.around(
      3,
      (k) => {
        for (const s of [1, 0, -1])
          k.leaf(
            [0.4, 0.04, 0.05 * s],
            [0.52, 0.22 - 0.05 * Math.abs(s), 0.14 * s],
            [0, 0, 1],
            0.08,
            C.leaf,
            C.leafLight,
          );
      },
      1.2,
    );
    return kit;
  },
  { grounded: true },
);
export const cracks = glow(() => {
  const kit = new Kit();
  kit.around(
    4,
    (k, i) => {
      const at = (y: number) => 0.228 + (0.66 - y) * 0.375;
      k.bend(
        [
          [at(0.52), 0.52, 0.02],
          [at(0.42), 0.42, -0.03],
          [at(0.3), 0.3, 0.03],
          [at(0.2), 0.2, -0.01],
        ],
        (t) => 0.02 * Math.sin(Math.PI * (0.15 + 0.8 * t)),
        i % 2 ? 0xff8a2a : 0xffb13d,
        4,
      );
    },
    0.95,
  );
  return kit;
});

// 3. A stone idol with four dino heads.
export const pillar = once(
  () => {
    const kit = new Kit();
    kit
      .box([0.84, 0.13, 0.84], [0, 0.065, 0], C.darkStone)
      .box([0.68, 0.1, 0.68], [0, 0.175, 0], C.stone);
    kit.box([0.4, 0.5, 0.4], [0, 0.44, 0], C.stone);
    kit.around(4, (k) => {
      k.box([0.03, 0.05, 0.36], [0.415, 0.065, 0], C.teal);
      k.rock([0.36, 0.2, 0.3], 0.1, C.moss, { seed: 3, flat: 0.45, fine: 0 });
    });
    return kit;
  },
  { grounded: true },
);
export const idol = once(() => {
  const kit = new Kit();
  kit.around(
    4,
    (k) => {
      // Built like the raptors: a long snout, angry lids and a row of teeth.
      k.bend(
        [
          [0.08, 0.68, 0],
          [0.24, 0.72, 0],
          [0.4, 0.65, 0],
          [0.54, 0.59, 0],
        ],
        (t) => 0.165 - 0.085 * t,
        C.stone,
        8,
      );
      k.bend(
        [
          [0.14, 0.44, 0],
          [0.32, 0.41, 0],
          [0.49, 0.42, 0],
        ],
        (t) => 0.1 - 0.045 * t,
        C.darkStone,
        6,
      );
      k.box([0.36, 0.05, 0.13], [0.33, 0.5, 0], C.tar, [0, 0, -0.08]);
      k.ball([0.5, 0.46, 0], 0.06, C.tar, [1, 1.3, 1]);
      for (const z of sides) {
        k.eye([0.3, 0.76, z * 0.115], 0.062, C.yellow, z * 0.6);
        k.box([0.17, 0.045, 0.09], [0.28, 0.835, z * 0.1], C.teal, [0, 0, -0.35]);
        k.ball([0.53, 0.625, z * 0.04], 0.018, C.dark, [1, 1, 1], 0);
        for (let i = 0; i < 4; i++) {
          k.cone([0.34 + i * 0.055, 0.56, z * 0.07], 0.024, 0.075, C.bone, [Math.PI, 0, 0], 4);
        }
      }
      k.cone([0.42, 0.71, 0], 0.04, 0.12, C.red, [0, 0, -0.4], 5);
    },
    Math.PI / 4,
  );
  kit.lathe(
    [
      [0.1, 0.78],
      [0.19, 0.88],
      [0.2, 0.95],
      [0.15, 0.95],
    ],
    (i, k) => (i === 1 && k % 2 ? C.teal : C.stone),
    10,
  );
  return kit.disc([0, 0.93, 0], 0.17, C.tar, 10);
});

// 4. A barrel with bamboo pipes and bellows.
const barrel = once(
  () => {
    const kit = new Kit();
    const staves = [C.wood, C.paleWood, 0x9b6a3d];
    kit.around(3, (k) => k.rock([0.3, 0.05, 0], 0.13, C.stone, { seed: 6, flat: 0.7, moss: 0.78 }));
    kit.lathe(
      [
        [0.25, 0.06],
        [0.31, 0.24],
        [0.31, 0.42],
        [0.25, 0.6],
      ],
      (_, k) => staves[k % 3] ?? 0,
      12,
    );
    kit.disc([0, 0.57, 0], 0.25, C.tar, 12);
    for (const [y, r] of [
      [0.14, 0.292],
      [0.53, 0.287],
    ] as const)
      kit.ring([0, y, 0], r, 0.026, C.copper);
    // A painted warning: a black drop.
    for (const turn of [0, Math.PI / 2]) {
      kit.around(
        1,
        (k) =>
          k
            .ball([0.305, 0.31, 0], 0.08, C.tar, [0.35, 1, 1])
            .cone([0.31, 0.36, 0], 0.062, 0.12, C.tar, undefined, 6),
        turn,
      );
    }
    runs(kit, 0.6, 0.22, (y) => 0.265 + (0.6 - y) * 0.25, 4);
    return kit;
  },
  { grounded: true },
);
const bellows = once(() => {
  const kit = new Kit();
  kit.box([0.26, 0.035, 0.22], [0, 0, 0], C.darkWood);
  for (let i = 0; i < 3; i++)
    kit.box(
      [0.22 - (i % 2) * 0.05, 0.05, 0.19 - (i % 2) * 0.04],
      [0, 0.04 + i * 0.05, 0],
      i % 2 ? 0x9c4a34 : C.red,
    );
  return kit
    .box([0.27, 0.035, 0.23], [0, 0.19, 0], C.wood)
    .log([0, 0.2, 0], [0, 0.27, 0], 0.03, C.bone);
});
const bamboo = 0xa9b84f;
const sprinkler = once(() => {
  const kit = new Kit();
  kit.log([0, 0.5, 0], [0, 0.86, 0], 0.055, bamboo, { sides: 7 });
  for (const y of [0.64, 0.78]) kit.ring([0, y, 0], 0.057, 0.014, 0x7f8f36);
  kit.ball([0, 0.88, 0], 0.095, C.copper);
  kit.around(
    4,
    (k) => {
      k.log([0.05, 0.88, 0], [0.4, 0.95, 0], 0.04, bamboo, { sides: 7, cap: C.tar });
      k.ring([0.22, 0.915, 0], 0.042, 0.013, 0x7f8f36, [0, Math.PI / 2, 0]);
      k.winding([0.32, 0.934, 0], [0.38, 0.946, 0], 0.05, 2, C.red);
    },
    Math.PI / 4,
  );
  return kit;
});

export const tarLooks: readonly TarLook[] = [
  {
    name: 'Witch-doctor cauldron',
    note: 'A round copper pot with tar running down its sides, over a real flickering fire. Closest to the one today.',
    create: () => {
      const pot = group(cauldron());
      const flames = [0, 1, 2, 3].map(() => flame());
      const model = group(hearth(), pot, ...flames);
      return {
        model,
        spouts: fourSpouts(0.3, 0.76),
        surface: { at: new Vector3(0, 0.72, 0), reach: 0.19, parent: pot },
        pose(pose, clock, power) {
          squash(pot, pose, clock);
          pot.rotation.y = pose.spin;
          flames.forEach((each, i) => {
            const angle = 0.8 + (i / 4) * 2 * Math.PI;
            const size =
              (0.75 + 0.55 * power) * (1 + 0.25 * Math.sin(clock * (9 + i * 2.3) + i * 2));
            each.position.set(Math.cos(angle) * 0.25, 0.05, Math.sin(angle) * 0.25);
            each.scale.set(1, size, 1);
            each.rotation.y = clock * (1 + i * 0.4);
          });
        },
      };
    },
  },
  {
    name: 'Tar volcano',
    note: 'A small rocky cone with glowing cracks and black streams. Looks like a piece of the land, not a machine.',
    create: () => {
      const lava = cracks();
      const body = group(cone(), lava);
      const model = group(body);
      return {
        model,
        spouts: fourSpouts(0.1, 0.74),
        surface: { at: new Vector3(0, 0.65, 0), reach: 0.09, parent: body },
        pose(pose, clock, power) {
          squash(body, pose, clock);
          body.rotation.y = pose.spin;
          const grown = 1 + (0.012 + 0.02 * power) * Math.sin(clock * (3 + 5 * power));
          lava.scale.set(grown, 1, grown);
        },
      };
    },
  },
  {
    name: 'Four-headed idol',
    note: 'A mossy stone temple piece. Four carved dino heads drool and spit tar to every side.',
    create: () => {
      const heads = group(idol());
      const model = group(pillar(), heads);
      return {
        model,
        spouts: fourSpouts(0.52, 0.5),
        surface: { at: new Vector3(0, 0.93, 0), reach: 0.11, parent: heads },
        pose(pose, clock) {
          squash(heads, pose, clock);
          heads.rotation.y = pose.spin;
        },
      };
    },
  },
  {
    name: 'Barrel and bellows',
    note: 'A tar barrel with a bamboo sprinkler on top and two red bellows that pump. The most mechanical one.',
    create: () => {
      const [vat, head] = [barrel(), group(sprinkler())];
      const pumps = [bellows(), bellows()];
      const body = group(vat, head);
      const model = group(body, ...pumps);
      return {
        model,
        spouts: fourSpouts(0.42, 0.95),
        surface: { at: new Vector3(0, 0.57, 0), reach: 0.18, parent: body },
        pose(pose, clock) {
          squash(body, pose, clock);
          head.rotation.y = pose.spin;
          pumps.forEach((pump, i) => {
            const up = i ? 1 - pose.pump : pose.pump;
            pump.position.set(i ? -0.05 : 0.38, 0.02, i ? 0.38 : -0.05);
            pump.rotation.y = i ? Math.PI / 2 : 0;
            pump.scale.set(0.9, 0.7 + 0.75 * up, 0.9);
          });
        },
      };
    },
  },
];

export class TarTower implements TowerModel {
  readonly model = new Group();
  private readonly rig: TarRig;
  private readonly move: TarMove;
  private readonly spray: Spray;
  private readonly bubbles: Bubbles;
  private clock = Math.random() * 10;
  private power = 0;
  private turned = 0;

  constructor(look: TarLook, move: TarMove, spray: SprayOption, range: number) {
    this.rig = look.create();
    this.move = move;
    this.spray = spray.create(range);
    const { at, reach, parent } = this.rig.surface;
    this.bubbles = new Bubbles(at, reach);
    parent.add(this.bubbles.model);
    this.model.add(this.rig.model, this.spray.model);
    this.update(null, 0);
  }

  update(_heading: number | null, seconds: number, inRange = false): void {
    this.clock += seconds;
    this.power += ((inRange ? 1 : 0) - this.power) * (1 - Math.exp(-(inRange ? 9 : 4) * seconds));
    if (this.power < 0.004) this.power = 0;
    this.turned += seconds * this.power;
    const pose = this.move.pose(this.clock, this.power, this.turned);
    this.rig.pose(pose, this.clock, this.power);
    this.bubbles.update(seconds * (1 + this.power));
    const spouts = this.rig.spouts.map((spout) =>
      spout
        .clone()
        .multiply(new Vector3(1, pose.squash, 1))
        .applyAxisAngle(up, pose.spin),
    );
    this.spray.update({
      seconds,
      clock: this.clock,
      spouts,
      on: inRange,
      power: this.power,
      flow: pose.flow,
    });
  }

  /** Tar does its work all the time, so there is no single attack to show. */
  fire(): void {}
}
const up = new Vector3(0, 1, 0);
