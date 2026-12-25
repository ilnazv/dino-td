import { Group, MathUtils, type Mesh, type Object3D, Vector3 } from 'three';
import type { Effects } from '../effects';
import { Hornets } from '../hornets';
import { grit, type PuffKind, Puffs, roundPuff, Trail } from '../puffs';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import {
  buck,
  Catapult,
  loadSize,
  RELEASE_SECONDS,
  releaseFinder,
  StoneFlight,
  timing,
  windUp,
} from './catapult';
import { Crew } from './crew';
import { colors, Kit, once } from './kit';
import { headingTo, type Launch, type TowerLook } from './look';

const { lerp } = MathUtils;
const sides = [1, -1] as const;
const LEAF = 0x4f8f3e;
const LEAF_LIGHT = 0x6bad4f;

const PAPER = [0xe2b04a, 0xc98a34, 0xefca6e, 0xb97a2c] as const;
/** Radians per second. */
const NEST_TUMBLE = 8;

/** A paper nest with bands, around its middle. */
const createNest = once(() =>
  new Kit()
    .lathe(
      [
        [0, -0.2],
        [0.09, -0.18],
        [0.155, -0.09],
        [0.17, 0],
        [0.15, 0.09],
        [0.09, 0.16],
        [0.03, 0.2],
        [0, 0.2],
      ],
      (ring) => PAPER[ring % PAPER.length] ?? PAPER[0],
      10,
    )
    .around(3, (kit) => kit.ball([0.15, -0.05, 0], 0.05, colors.dark, [0.5, 1, 1])),
);
const nestOf = (size: number) => () => {
  const nest = createNest();
  nest.scale.setScalar(size);
  return nest;
};

/** Throws a nest that breaks open. The hornets that come out are drawn by `SwarmShow`. */
function launchNest(effects: Effects, shot: Launch, size: number, start?: Vector3): void {
  const trail = new Trail(buzz, 0.12, 50, 0.12);
  const nest = nestOf(size)();
  const model = new Group();
  model.add(nest);
  model.rotation.y = -headingTo(shot.from, shot.to);
  effects.add(
    new StoneFlight({
      ...timing(shot, start),
      model,
      onFly: (at, progress) => {
        nest.rotation.z = -NEST_TUMBLE * progress * shot.duration;
        trail.follow(at);
      },
      onHit: (at) => {
        trail.puffs.finish();
        const flying = new Puffs(shreds, SHREDS);
        flying.burst(at, SHREDS, 2, 3);
        flying.finish();
        effects.add(flying);
      },
    }),
  );
  effects.add(trail.puffs);
}

const buzz: PuffKind = { shape: roundPuff, colors: [0xffc81f, 0x2a1a10], size: 0.035, life: 0.4 };
const shreds: PuffKind = { shape: grit, colors: PAPER, size: 0.06, life: 0.7, gravity: 7 };
const SHREDS = 16;

const PETALS = [0xff6fa8, 0xffffff, 0xff9d3b, 0xc77bff] as const;
const FLOWERS = [
  [0.45, 0.28, 0.26],
  [0.3, 0.3, 0.27],
  [-0.42, 0.28, 0.26],
  [-0.42, 0.28, -0.26],
  [0.45, 0.28, -0.26],
  [0.1, 0.9, 0.2],
  [0.1, 0.9, -0.2],
] as const;
const createFlowers = once(() => {
  const kit = new Kit();
  FLOWERS.forEach(([x, y, z], i) => {
    for (let petal = 0; petal < 5; petal++) {
      const angle = (petal / 5) * 2 * Math.PI;
      const [right, down] = [Math.cos(angle), Math.sin(angle)];
      const tip = [x + 0.11 * right, y + 0.05, z + 0.11 * down] as const;
      kit.leaf([x, y, z], tip, [-down, 0, right], 0.09, PETALS[i % PETALS.length] ?? PETALS[0]);
    }
    kit.ball([x, y + 0.04, z], 0.035, colors.yellow, [1, 1, 1], 0);
  });
  return kit;
});

/** Flowers all over the frame, and spare nests at the back. */
function createExtras(): Object3D {
  const extras = new Group();
  extras.add(createFlowers());
  for (const z of sides) {
    const nest = nestOf(0.72)();
    nest.position.set(-0.4, 0.36, z * 0.14);
    extras.add(nest);
  }
  return extras;
}

/** A tower with some hornets around it. */
function withHornets(
  tower: TowerModel,
  { count, size, at, reach }: { count: number; size: number; at: Vector3; reach: number },
  still: readonly Object3D[] = [],
): TowerModel {
  const hornets = new Hornets(count, size);
  return new Crew([tower], {
    still: [...still, hornets.model],
    move: (clock) => hornets.fly(at, reach, 0.65, clock),
  });
}

const NEST = 1.05;

/** The catapult in flowers, which throws hornets' nests. */
export const hornetNestLook: TowerLook = {
  create: () =>
    withHornets(new Catapult({ load: nestOf(NEST), extras: createExtras }), {
      count: 5,
      size: 0.8,
      at: new Vector3(0, 0.45, 0),
      reach: 0.6,
    }),
  launch: (effects, shot) => launchNest(effects, shot, NEST),
};

/** An earth mound with stones and grass, and the stake that holds the palm down. */
const createMound = once(
  () => {
    const kit = new Kit().lathe(
      [
        [0.47, 0],
        [0.4, 0.09],
        [0.2, 0.15],
        [0, 0.17],
      ],
      (ring, side) => ((ring + side) % 3 ? 0x9a6a41 : 0x85582f),
      11,
    );
    kit.around(8, (part, i) =>
      part.rock([0.4, 0.05, 0], 0.11, i % 2 ? colors.stone : colors.darkStone, {
        seed: i + 6,
        flat: 0.8,
        moss: 0.72,
      }),
    );
    const grow = (part: Kit, i: number) => {
      for (const side of sides) {
        const tip = [0.42, 0.25 + 0.05 * (i % 2), side * 0.09] as const;
        part.leaf([0.24, 0.12, 0], tip, [0, 0, 1], 0.07, LEAF, LEAF_LIGHT, 0.2);
      }
    };
    kit.around(6, grow, 0.3);
    return kit.log([-0.48, 0, 0], [-0.55, 0.22, 0], 0.045, colors.darkWood, { cap: colors.cut });
  },
  { grounded: true },
);
const SEGMENT = 0.155;
const SEGMENTS = 6;
/** Height of the lowest segment. */
const ROOT = 0.13;
const createSegment = once(() =>
  new Kit()
    .log([0, -0.02, 0], [0, SEGMENT, 0], 0.075, 0x9b7044, { r2: 0.095, sides: 8 })
    .log([0, SEGMENT - 0.025, 0], [0, SEGMENT + 0.012, 0], 0.1, 0x6f4a2a, { r2: 0.09, sides: 8 }),
);
/** Leaves and coconuts, and a hide that holds the nest. */
const createCrown = once(() =>
  new Kit()
    .around(8, (kit, i) => {
      const droop = 0.1 + 0.07 * (i % 2);
      const [across, light] = [[0, 0, 1] as const, LEAF_LIGHT];
      kit.leaf([0.04, 0, 0], [0.27, 0.09, 0], across, 0.14, LEAF, light, 0.18);
      kit.leaf([0.2, 0.08, 0], [0.46, 0.05 - droop, 0], across, 0.12, light, 0x9acb55, 0.18);
    })
    .ball([-0.08, -0.05, 0.08], 0.06, 0x5a3a22)
    .ball([-0.1, -0.05, -0.05], 0.06, 0x5a3a22)
    .log([0.03, 0.03, 0], [0.1, 0.03, 0], 0.13, colors.hide, { r2: 0.16, sides: 8 })
    .ring([0.1, 0.03, 0], 0.155, 0.02, colors.red, [0, Math.PI / 2, 0]),
);
const CROWN = 1.3;
/** One tile long, to be stretched. */
const createRope = once(() =>
  new Kit().log([0, 0, 0], [0, 1, 0], 0.018, colors.rope, { sides: 5 }),
);
const STAKE = new Vector3(-0.54, 0.19, 0);
const UP = new Vector3(0, 1, 0);

/** A living palm that is roped down to a stake, and whips upright. */
export class Palm implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly segments: readonly Mesh[] = Array.from({ length: SEGMENTS }, createSegment);
  private readonly rope = createRope();
  private readonly nest = new Group();
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor(size: number) {
    let below: Object3D = this.body;
    this.segments.forEach((segment, i) => {
      segment.position.y = i ? SEGMENT : ROOT;
      below.add(segment);
      below = segment;
    });
    const crown = createCrown();
    crown.position.y = SEGMENT;
    crown.scale.setScalar(CROWN);
    this.nest.name = 'nest';
    this.nest.add(nestOf(size / CROWN)());
    this.nest.position.set(0.17, 0.04, 0);
    crown.add(this.nest);
    below.add(crown);
    this.body.add(createMound(), this.rope);
    this.top.add(this.body);
    this.model.add(this.top);
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.sinceShot += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.sinceShot = 0;
    this.pose();
  }

  private pose(): void {
    const time = this.sinceShot;
    const wound = windUp(time);
    buck(this.body, time - RELEASE_SECONDS);
    // Follows the trunk up to find out where the crown is.
    const end = new Vector3(0, ROOT, 0);
    let angle = 0;
    this.segments.forEach((segment, i) => {
      // It bends least at the root.
      segment.rotation.z = lerp(-0.07, 0.27, wound) * (i ? 1.1 : 0.5);
      angle += segment.rotation.z;
      end.x -= Math.sin(angle) * SEGMENT;
      end.y += Math.cos(angle) * SEGMENT;
    });
    this.nest.rotation.z = -angle;
    const size = loadSize(time);
    this.nest.visible = size > 0.01;
    this.nest.scale.setScalar(Math.max(0.01, size));
    // The rope is let go to shoot.
    this.rope.visible = wound > 0.35;
    const along = STAKE.clone().sub(end);
    this.rope.position.copy(end);
    this.rope.scale.y = along.length();
    this.rope.quaternion.setFromUnitVectors(UP, along.normalize());
  }
}

const createBranch = once(
  () =>
    new Kit()
      .bend(
        [
          [-0.52, 0, 0.2],
          [-0.62, 0.5, 0.22],
          [-0.6, 0.95, 0.3],
          [-0.42, 1.02, 0.42],
        ],
        (t) => 0.07 - 0.035 * t,
        colors.darkWood,
        6,
      )
      .log([-0.42, 1.02, 0.42], [-0.42, 0.88, 0.42], 0.03, colors.rope, { sides: 5 })
      .leaf([-0.45, 1, 0.4], [-0.2, 1.05, 0.4], [0, 0, 1], 0.16, LEAF, LEAF_LIGHT)
      .leaf([-0.45, 1, 0.4], [-0.6, 1.08, 0.2], [1, 0, 0], 0.16, LEAF, LEAF_LIGHT),
  { grounded: true },
);
/** The queen's hive, on a branch next to the palm. */
function createHive(): Object3D {
  const hive = nestOf(1.45)();
  hive.position.set(-0.42, 0.62, 0.42);
  return hive;
}

const QUEENS_NEST = 1.3;
const releasePoint = releaseFinder(() => new Palm(QUEENS_NEST), 'nest');

export const queensPalmLook: TowerLook = {
  create: () =>
    withHornets(
      new Palm(QUEENS_NEST),
      { count: 12, size: 1, at: new Vector3(-0.3, 0.45, 0.3), reach: 0.55 },
      [createBranch(), createHive()],
    ),
  launch: (effects, shot) =>
    launchNest(effects, shot, QUEENS_NEST, releasePoint(shot.from, headingTo(shot.from, shot.to))),
};
