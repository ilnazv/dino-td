import {
  type BufferGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from 'three';
import type { Effect } from '../render/effects';
import { type Battle, clamp01, type Fighter, type Foe } from './battle';
import { ARM, basketArm, catapultLooks, chassis } from './catapultLooks';
import { C, Kit, once } from './kit';
import { catapultMoves, STONE_RELEASE } from './moves';
import { carry, group, type ShotOption, type ThrowLook, type ThrowMove } from './rig';
import {
  boulder,
  burst,
  dust,
  Flight,
  ground,
  lobbed,
  Mark,
  netOfStones,
  roll,
  stoneShots,
  trail,
} from './shots';
import { Thrower, together } from './throwers';

const { lerp, smoothstep } = MathUtils;
const sides = [1, -1] as const;
const mangonel = catapultLooks[0] as ThrowLook;
const trebuchet = catapultLooks[2] as ThrowLook;
const palm = catapultLooks[3] as ThrowLook;
const heavyBuck = catapultMoves[1] as ThrowMove;
const shudder = catapultMoves[0] as ThrowMove;
const net = stoneShots.find(({ name }) => name === 'Net of stones') as ShotOption;

const scaled = (make: () => Object3D, size: number) => () => {
  const one = make();
  one.scale.multiplyScalar(size);
  return group(one);
};

// 1. Bigger and bigger boulders.
/** Stones hung on the frame, and iron-hard bone rims on the wheels. */
const braces = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    for (const x of [-0.29, 0.29]) kit.ring([x, 0.17, z * 0.4], 0.17, 0.03, C.bone, [0, 0, 0]);
    kit.log([-0.44, 0.3, z * 0.24], [0.44, 0.3, z * 0.24], 0.045, C.paleWood, { cap: C.cut });
    kit.rock([0.34, 0.36, z * 0.24], 0.13, C.stone, { seed: 4 + z, moss: 0.6 });
    kit.rock([-0.38, 0.36, z * 0.24], 0.11, C.darkStone, { seed: 7 + z, moss: 0.6 });
    kit.winding([0.1, 0.4, z * 0.23], [0.1, 0.54, z * 0.22], 0.085, 3, C.red);
  }
  return kit;
});

function thump(battle: Battle, at: Vector3, radius: number): void {
  const { effects } = battle;
  effects.add(new Mark(at, 'disc', 0xfff3c4, { radius, life: 0.5, opacity: 0.45 }));
  effects.add(new Mark(at, 'disc', 0x6b4a2c, { radius: 0.5, life: 1.4, opacity: 0.6 }, 0.034));
  burst(effects, ground(at), { ...dust, size: 0.22 }, 18, 4.2 * radius, 1.1);
  burst(
    effects,
    ground(at),
    {
      colors: [C.stone, C.darkStone, C.moss],
      mixed: true,
      size: 0.085,
      life: 0.8,
      gravity: 8,
      shape: 'chip',
    },
    15,
    2.1,
    4.2,
  );
}

const lob = (size: number): Pick<ConstructorParameters<typeof Thrower>[0], 'launch'> => ({
  launch({ effects }, shot, start, release) {
    const crumbs = trail(
      effects,
      { colors: [0xd9c7a2, 0xb9a783], size: 0.06, life: 0.45 },
      0.12,
      60,
      0.07,
    );
    effects.add(
      new Flight({
        ...lobbed,
        model: scaled(boulder, size)(),
        start,
        shot,
        release,
        pose: roll(9),
        fly: crumbs.follow,
        hit: crumbs.end,
      }),
    );
  },
});

const bigBoulder = (): Fighter => {
  const look: ThrowLook = {
    ...mangonel,
    create: () => {
      const rig = mangonel.create();
      const top = group(rig.top, braces());
      return { ...rig, top };
    },
  };
  return new Thrower({
    look,
    move: heavyBuck,
    load: scaled(boulder, 1.55),
    release: STONE_RELEASE,
    perSecond: 0.5,
    range: 3.5,
    flight: 0.5,
    splash: 1.2,
    scale: 1.06,
    ...lob(1.55),
    land(battle, _foe, at) {
      thump(battle, at, 1.2);
      battle.splash(at, 1.2, 45);
    },
  });
};

const crackShape = once(() => {
  const kit = new Kit();
  kit.around(7, (k, i) => {
    const long = 0.75 + 0.25 * ((i * 0.618) % 1);
    const bend = i % 2 ? 0.09 : -0.09;
    k.face(
      [
        [0.1, 0, 0.09],
        [0.5 * long, 0, bend + 0.05],
        [0.5 * long, 0, bend - 0.05],
        [0.1, 0, -0.09],
      ],
      0x3a2617,
    );
    k.face(
      [
        [0.5 * long, 0, bend + 0.05],
        [long, 0, -bend * 0.3],
        [0.5 * long, 0, bend - 0.05],
      ],
      0x3a2617,
    );
  });
  return kit;
});
const shard = once(() =>
  new Kit()
    .cone([0, -0.1, 0], 0.13, 0.5, 0x9a7a55, [0, 0, -0.35], 5)
    .cone([-0.06, -0.1, 0.08], 0.09, 0.33, 0x7d5f40, [0.3, 0, -0.2], 5),
);
/** The ground cracks, and a ring of earth and rock runs outwards. */
class Quake implements Effect {
  readonly model = new Group();
  private readonly cracks = crackShape();
  private readonly shards: Mesh[];
  private age = 0;
  constructor(
    at: Vector3,
    private readonly radius: number,
  ) {
    this.model.position.copy(at).setY(0.045);
    this.shards = Array.from({ length: 15 }, () => shard());
    this.model.add(this.cracks, ...this.shards);
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    const { age, radius } = this;
    const open = smoothstep(age, 0, 0.12) * (1 - smoothstep(age, 1.1, 1.7));
    this.cracks.scale.set(
      radius * smoothstep(age, 0, 0.16) + 0.01,
      1,
      Math.max(0.01, radius * open),
    );
    this.shards.forEach((one, i) => {
      const inner = i % 3 === 0;
      const angle = (i / this.shards.length) * 2 * Math.PI + (inner ? 0.2 : 0);
      const reach = radius * (inner ? 0.45 : 0.88);
      const from = inner ? 0.02 : 0.11;
      const up =
        smoothstep(age, from, from + 0.09) * (1 - smoothstep(age, from + 0.4, from + 0.85));
      one.position.set(Math.cos(angle) * reach, -0.3 * (1 - up), Math.sin(angle) * reach);
      one.rotation.y = -angle;
      one.scale.setScalar(Math.max(0.01, up * (inner ? 0.8 : 1.1)));
    });
    return age < 1.7;
  }
}

const quakeTrebuchet = (): Fighter =>
  new Thrower({
    look: trebuchet,
    move: heavyBuck,
    load: scaled(boulder, 1.75),
    release: STONE_RELEASE,
    perSecond: 0.42,
    range: 4.5,
    flight: 0.6,
    splash: 1.6,
    scale: 1.14,
    ...lob(2),
    land(battle, _foe, at) {
      thump(battle, at, 1.6);
      battle.effects.add(new Quake(at, 1.6));
      battle.splash(at, 1.6, 80, (foe) => {
        foe.push = 0.6;
      });
    },
  });

// 2. Nets of stones.
/** A rack with spare nets at the back. */
const netRack = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    kit.log([-0.44, 0.2, z * 0.16], [-0.5, 0.62, z * 0.16], 0.03, C.darkWood);
    kit.rock([-0.5, 0.36, z * 0.13], 0.1, C.stone, { seed: 5 + z, moss: 0.6 });
    kit.rock([-0.42, 0.33, z * 0.02], 0.09, C.darkStone, { seed: 8 + z, moss: 0.6 });
    kit.ring([-0.47, 0.36, z * 0.1], 0.125, 0.016, C.rope, [0, 0.8, 0]);
    kit.ring([-0.47, 0.36, z * 0.1], 0.125, 0.016, C.rope);
  }
  return kit.log([-0.5, 0.6, -0.24], [-0.5, 0.6, 0.24], 0.032, C.wood, { cap: C.cut });
});
const stoneNet = (): Fighter => {
  const look: ThrowLook = {
    ...mangonel,
    create: () => {
      const rig = mangonel.create();
      return { ...rig, top: group(rig.top, netRack()) };
    },
  };
  return new Thrower({
    look,
    move: shudder,
    load: scaled(netOfStones, 1.15),
    release: STONE_RELEASE,
    perSecond: 0.55,
    range: 3.5,
    flight: 0.5,
    splash: 1.5,
    launch: ({ effects }, shot, start, release) => net.launch(effects, shot, start, release),
    land: (battle, _foe, at) => battle.splash(at, 1.5, 25),
  });
};

/** A shared frame for two arms, with a straw roof between them. */
const doubleFrame = once(
  () => {
    const kit = new Kit();
    kit.log([0, 0.1, 0], [0, 0.2, 0], 0.5, C.darkWood, { sides: 12, cap: C.paleWood });
    kit.around(10, (k, i) =>
      k.rock([0.5, 0.06, 0], 0.11, i % 2 ? C.stone : C.darkStone, {
        seed: i + 3,
        flat: 0.8,
        moss: 0.7,
      }),
    );
    return kit;
  },
  { grounded: true },
);
const twin = (z: number): ThrowLook => ({
  name: '',
  note: '',
  create: () => {
    const [arm, muzzle] = [group(basketArm()), new Object3D()];
    arm.position.set(0, 0.3, 0);
    muzzle.position.set(0.16, ARM - 0.02, 0);
    arm.add(muzzle);
    const frame = group(chassis(), arm);
    // Narrow, so that two fit next to each other.
    frame.scale.set(0.94, 1, 0.66);
    frame.position.set(0, 0.06, z * 0.27);
    const body = group(frame);
    return {
      top: group(body),
      muzzle,
      pose(pose) {
        carry(body, pose);
        arm.rotation.z = lerp(-0.02, 1.32, pose.draw);
        muzzle.rotation.z = -arm.rotation.z;
      },
    };
  },
});
const rockslide = (): Fighter => {
  const one = (z: number, pick: (foes: readonly Foe[]) => Foe | undefined) =>
    new Thrower({
      look: twin(z),
      move: shudder,
      load: scaled(netOfStones, 1.2),
      release: STONE_RELEASE,
      perSecond: 0.6,
      range: 3.5,
      flight: 0.5,
      splash: 1.5,
      pick,
      launch: ({ effects }, shot, start, release) => net.launch(effects, shot, start, release),
      land: (battle, _foe, at) => battle.splash(at, 1.5, 30),
    });
  // Both turn together, so the second one aims a little further back only when it throws.
  return together(
    [one(1, (foes) => foes[0]), one(-1, (foes) => foes[Math.min(foes.length - 1, 4)])],
    [doubleFrame()],
  );
};

// 3. Hornets.
const nestPaint = [0xe2b04a, 0xc98a34, 0xefca6e, 0xb97a2c];
/** A paper nest with bands, around its middle. */
const nest = once(() => {
  const kit = new Kit().lathe(
    [
      [0, -0.2],
      [0.09, -0.18],
      [0.155, -0.09],
      [0.17, 0],
      [0.15, 0.09],
      [0.09, 0.16],
      [0.03, 0.2],
      [0, 0.2],
    ].map(([r, y]) => [r, y] as [number, number]),
    (i) => nestPaint[i % 4] ?? 0,
    10,
  );
  kit.around(3, (k) => k.ball([0.15, -0.05, 0], 0.05, C.dark, [0.5, 1, 1]));
  return kit;
});
const hornetShape = (() => {
  let shape: BufferGeometry | undefined;
  return () => {
    shape ??= new Kit()
      .ball([0.05, 0, 0], 0.05, 0xffc81f, [1.1, 0.9, 0.9], 0)
      .ball([-0.02, 0, 0], 0.056, 0x2a1a10, [0.8, 1, 1], 0)
      .ball([-0.08, 0, 0], 0.052, 0xffc81f, [1.2, 0.9, 0.9], 0)
      .cone([-0.12, 0, 0], 0.025, 0.07, 0x2a1a10, [0, 0, Math.PI / 2], 4)
      .leaf([0, 0.03, 0], [-0.06, 0.12, 0.13], [1, 0, 0], 0.08, 0xffffff, 0xdff3ff)
      .leaf([0, 0.03, 0], [-0.06, 0.12, -0.13], [1, 0, 0], 0.08, 0xffffff, 0xdff3ff)
      .build();
    return shape;
  };
})();
const hornetPaint = new MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  emissive: 0x5a4a10,
});
const X = new Vector3(1, 0, 0);

/** Hornets that whirl around a point. */
class Hornets extends InstancedMesh {
  private clock = Math.random() * 9;
  constructor(
    private readonly many: number,
    private readonly size = 1,
  ) {
    super(hornetShape(), hornetPaint, many);
    this.frustumCulled = false;
  }
  fly(at: Vector3, reach: number, height: number, seconds: number, share = 1): void {
    this.clock += seconds;
    const spot = (i: number, t: number) => {
      const speed = 2.6 + 1.7 * ((i * 0.618) % 1);
      const a = i * 2.4 + t * speed * (i % 2 ? 1 : -1);
      const r = reach * (0.35 + 0.6 * Math.abs(Math.sin(i * 1.7 + t * 1.3)));
      return new Vector3(
        at.x + Math.cos(a) * r,
        at.y + height * (0.5 + 0.45 * Math.sin(i * 3.1 + t * 3.7)),
        at.z + Math.sin(a) * r,
      );
    };
    for (let i = 0; i < this.many; i++) {
      const here = spot(i, this.clock);
      const ahead = spot(i, this.clock + 0.03)
        .sub(here)
        .normalize();
      const size = this.size * clamp01(share * this.many - i);
      this.setMatrixAt(
        i,
        new Matrix4().compose(
          here,
          new Quaternion().setFromUnitVectors(X, ahead),
          new Vector3().setScalar(size),
        ),
      );
    }
    this.instanceMatrix.needsUpdate = true;
  }
}

interface SwarmPlan {
  readonly many: number;
  readonly radius: number;
  readonly sting: number;
  readonly seconds: number;
  readonly follows: boolean;
}
/** Hornets that stay where their nest broke, or chase dinos from there, and sting. */
class Swarm implements Effect {
  readonly model = new Group();
  private readonly hornets: Hornets;
  private readonly at: Vector3;
  private readonly mark: Mark;
  private age = 0;
  constructor(
    private readonly battle: Battle,
    at: Vector3,
    private readonly plan: SwarmPlan,
  ) {
    this.at = at.clone();
    this.hornets = new Hornets(plan.many, 1.25);
    this.mark = new Mark(at, 'ring', 0xffc81f, {
      radius: plan.radius,
      life: plan.seconds,
      opacity: 0.75,
    });
    this.model.add(this.hornets, this.mark.model);
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    const { battle, plan, at, age } = this;
    if (plan.follows) {
      const next = battle.foes
        .filter(({ x, health }) => health > 0 && x > -3.2)
        .sort((a, b) => a.spot.distanceTo(at) - b.spot.distanceTo(at))[0];
      if (next) {
        const way = next.spot.sub(at);
        at.addScaledVector(way.normalize(), Math.min(next.spot.distanceTo(at), 2.6 * seconds));
      }
    }
    for (const foe of battle.inRange(plan.radius, { x: at.x, y: at.z })) {
      foe.sting = Math.max(foe.sting, plan.sting);
      if (Math.random() < 5 * seconds) foe.sinceHit = 0;
    }
    this.mark.update(seconds);
    this.mark.model.position.set(at.x, 0.03, at.z);
    const share = Math.min(clamp01(age / 0.25), clamp01((plan.seconds - age) / 0.5));
    this.hornets.fly(at, plan.radius, 1, seconds, share);
    return age < plan.seconds;
  }
}

const throwNest = (
  look: ThrowLook,
  move: ThrowMove,
  size: number,
  damage: number,
  perSecond: number,
  plan: SwarmPlan,
) =>
  new Thrower({
    look,
    move,
    load: scaled(nest, size),
    release: STONE_RELEASE,
    perSecond,
    range: 3.5,
    flight: 0.5,
    splash: 1,
    launch({ effects }, shot, start, release) {
      const bits = trail(
        effects,
        { colors: [0xffc81f, 0x2a1a10], mixed: true, size: 0.035, life: 0.4 },
        0.12,
        50,
        0.12,
      );
      effects.add(
        new Flight({
          ...lobbed,
          model: scaled(nest, size)(),
          start,
          shot,
          release,
          pose: roll(8),
          fly: bits.follow,
          hit: bits.end,
        }),
      );
    },
    land(battle, _foe, at) {
      burst(
        battle.effects,
        ground(at),
        { colors: nestPaint, mixed: true, size: 0.09, life: 0.7, gravity: 7, shape: 'feather' },
        16,
        2,
        3,
      );
      battle.splash(at, 1, damage);
      battle.effects.add(new Swarm(battle, at, plan));
    },
  });

/** Flowers and honey on the frame. */
const flowers = once(() => {
  const kit = new Kit();
  const petals = [0xff6fa8, 0xffffff, 0xff9d3b, 0xc77bff];
  for (const [i, [x, y, z]] of (
    [
      [0.45, 0.28, 0.26],
      [0.3, 0.3, 0.27],
      [-0.42, 0.28, 0.26],
      [-0.42, 0.28, -0.26],
      [0.45, 0.28, -0.26],
      [0.1, 0.9, 0.2],
      [0.1, 0.9, -0.2],
    ] as const
  ).entries()) {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * 2 * Math.PI;
      kit.leaf(
        [x, y, z],
        [x + 0.11 * Math.cos(a), y + 0.05, z + 0.11 * Math.sin(a)],
        [-Math.sin(a), 0, Math.cos(a)],
        0.09,
        petals[i % 4] ?? 0,
      );
    }
    kit.ball([x, y + 0.04, z], 0.035, C.yellow, [1, 1, 1], 0);
  }
  return kit;
});

const hornetNest = (): Fighter => {
  const look: ThrowLook = {
    ...mangonel,
    create: () => {
      const rig = mangonel.create();
      const spare = [1, -1].map((z) => {
        const one = scaled(nest, 0.72)();
        one.position.set(-0.4, 0.36, z * 0.14);
        return one;
      });
      return { ...rig, top: group(rig.top, flowers(), ...spare) };
    },
  };
  const idle = new Hornets(5, 0.8);
  return together(
    [
      throwNest(look, shudder, 1.05, 10, 0.5, {
        many: 16,
        radius: 1.2,
        sting: 28,
        seconds: 3,
        follows: false,
      }),
    ],
    [idle],
    (_battle, seconds) => idle.fly(new Vector3(0, 0.45, 0), 0.6, 0.6, seconds),
  );
};

const queensPalm = (): Fighter => {
  const look: ThrowLook = {
    ...palm,
    create: () => {
      const rig = palm.create();
      // A golden hive as big as a dino hangs on a branch at the back.
      const post = hivePost();
      return { ...rig, still: post };
    },
  };
  const idle = new Hornets(12, 1);
  return together(
    [
      throwNest(look, heavyBuck, 1.3, 15, 0.5, {
        many: 34,
        radius: 1.3,
        sting: 40,
        seconds: 4,
        follows: true,
      }),
    ],
    [idle],
    (_battle, seconds) => idle.fly(new Vector3(-0.3, 0.45, 0.3), 0.55, 0.7, seconds),
  );
};
const hivePost = () => {
  const post = hiveBranch();
  const hive = scaled(nest, 1.45)();
  hive.position.set(-0.42, 0.62, 0.42);
  return group(post, hive);
};
const hiveBranch = once(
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
        C.darkWood,
        6,
      )
      .log([-0.42, 1.02, 0.42], [-0.42, 0.88, 0.42], 0.03, C.rope, { sides: 5 })
      .leaf([-0.45, 1.0, 0.4], [-0.2, 1.05, 0.4], [0, 0, 1], 0.16, C.leaf, C.leafLight)
      .leaf([-0.45, 1.0, 0.4], [-0.6, 1.08, 0.2], [1, 0, 0], 0.16, C.leaf, C.leafLight),
  { grounded: true },
);

export const catapultFighters = {
  bigBoulder,
  quakeTrebuchet,
  stoneNet,
  rockslide,
  hornetNest,
  queensPalm,
};
