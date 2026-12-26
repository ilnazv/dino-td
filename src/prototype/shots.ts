import {
  BoxGeometry,
  CircleGeometry,
  Color,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  RingGeometry,
  Vector3,
} from 'three';
import type { Effect, Effects } from '../render/effects';
import type { Launch } from '../render/towers/look';
import { C, glow, Kit, once } from './kit';
import { group, type ShotOption, toScene } from './rig';

const { lerp, clamp, smoothstep } = MathUtils;
const sides = [1, -1] as const;
const shapes = {
  puff: new DodecahedronGeometry(1),
  chip: new IcosahedronGeometry(1.15, 0),
  splinter: new BoxGeometry(3.6, 0.8, 0.8),
  feather: new BoxGeometry(3, 0.25, 1.1),
};
const lit = new MeshStandardMaterial({ flatShading: true });
const bright = new MeshBasicMaterial();

export interface PuffSpec {
  /** Changes from the first to the last as it ages. */
  readonly colors: readonly number[];
  readonly size: number;
  readonly life: number;
  /** Its size at the end, as a share. */
  readonly grow?: number;
  readonly gravity?: number;
  readonly drag?: number;
  readonly glow?: boolean;
  readonly shape?: keyof typeof shapes;
  /** Each keeps one of the colours instead. */
  readonly mixed?: boolean;
}
interface Puff {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly size: number;
  readonly spin: number;
  age: number;
}

/** Many small things that fly, change colour and vanish: smoke, sparks, chips and trails. */
export class Puffs implements Effect {
  readonly model: InstancedMesh;
  private readonly spec: PuffSpec;
  private readonly puffs: Puff[] = [];
  private readonly colors: readonly Color[];
  private open = true;

  constructor(spec: PuffSpec, most: number) {
    this.spec = spec;
    this.colors = spec.colors.map((c) => new Color(c));
    this.model = new InstancedMesh(shapes[spec.shape ?? 'puff'], spec.glow ? bright : lit, most);
    this.model.frustumCulled = false;
    this.model.count = 0;
    this.model.setColorAt(0, new Color());
  }

  emit(at: Vector3, speed = new Vector3(), size = 1): this {
    if (this.puffs.length < this.model.instanceMatrix.count) {
      this.puffs.push({ at: at.clone(), speed, size, spin: Math.random() * 6, age: 0 });
    }
    return this;
  }

  /** Lets it end once everything has vanished. */
  finish(): this {
    this.open = false;
    return this;
  }

  update(seconds: number): boolean {
    const { life, size, grow = 0, gravity = 0, drag = 0, mixed } = this.spec;
    this.puffs.forEach((puff, i) => {
      puff.age += seconds;
      const t = Math.min(1, puff.age / life);
      puff.speed.y -= gravity * seconds;
      puff.speed.multiplyScalar(Math.exp(-drag * seconds));
      puff.at.addScaledVector(puff.speed, seconds);
      if (puff.at.y < 0.03) {
        puff.at.y = 0.03;
        puff.speed.set(puff.speed.x * 0.5, Math.abs(puff.speed.y) * 0.3, puff.speed.z * 0.5);
      }
      const now =
        t >= 1
          ? 0
          : size *
            puff.size *
            (grow > 1
              ? lerp(1, grow, Math.sqrt(t)) * (t > 0.6 ? (1 - t) / 0.4 : 1)
              : lerp(1, grow, t * t));
      turn.setFromAxisAngle(tumble, puff.spin + (gravity ? puff.age * 11 : puff.age * 2));
      this.model.setMatrixAt(i, matrix.compose(puff.at, turn, scale.setScalar(now)));
      const at = mixed ? i % this.colors.length : t * (this.colors.length - 1);
      const from = this.colors[Math.floor(at)] as Color;
      color.copy(from).lerp(this.colors[Math.ceil(at)] ?? from, at % 1);
      this.model.setColorAt(i, color);
    });
    this.model.count = this.puffs.length;
    this.model.instanceMatrix.needsUpdate = true;
    if (this.model.instanceColor) this.model.instanceColor.needsUpdate = true;
    if (this.open || this.puffs.some(({ age }) => age < life)) return true;
    this.model.dispose();
    return false;
  }
}
const matrix = new Matrix4();
const turn = new Quaternion();
const scale = new Vector3();
const color = new Color();
const tumble = new Vector3(1, 0.6, 0.4).normalize();
const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);

/** Throws things out to all sides. */
export function burst(
  effects: Effects,
  at: Vector3,
  spec: PuffSpec,
  count: number,
  out: number,
  rise: number,
  spread = 0,
): void {
  const puffs = new Puffs(spec, count);
  for (let i = 0; i < count; i++) {
    const angle = ((i + Math.random() * 0.6) / count) * 2 * Math.PI;
    const push = out * (0.55 + 0.6 * Math.random());
    const aside = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const from = at.clone().addScaledVector(aside, spread * Math.random());
    puffs.emit(
      from,
      aside.multiplyScalar(push).setY(rise * (0.4 + 0.9 * Math.random())),
      0.7 + 0.6 * Math.random(),
    );
  }
  effects.add(puffs.finish());
}

const discShape = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const ringShape = new RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
/** A flat mark that grows to exactly the area that was hit, and fades. */
export class Mark implements Effect {
  readonly model: Mesh;
  private readonly material: MeshBasicMaterial;
  private readonly plan: { radius: number; life: number; opacity: number };
  private age = 0;

  constructor(
    at: Vector3,
    shape: 'disc' | 'ring',
    tint: number,
    plan: Mark['plan'],
    height = 0.03,
  ) {
    this.material = new MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false });
    this.model = new Mesh(shape === 'disc' ? discShape : ringShape, this.material);
    this.model.position.copy(at).setY(height);
    this.plan = plan;
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { radius, life, opacity } = this.plan;
    const t = Math.min(1, this.age / life);
    this.model.scale.setScalar(Math.max(0.01, radius * smoothstep(this.age, -0.04, 0.12)));
    this.material.opacity = opacity * (1 - t ** 2);
    if (t < 1) return true;
    this.material.dispose();
    return false;
  }
}

/** A quick flash at the point of a hit. */
export class Flash implements Effect {
  readonly model: Mesh;
  private age = 0;
  private readonly size: number;
  constructor(at: Vector3, size: number, make: () => Mesh) {
    this.size = size;
    this.model = make();
    this.model.position.copy(at);
    this.model.rotation.y = Math.random() * 3;
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    const t = this.age / 0.14;
    this.model.scale.setScalar(
      Math.max(0.01, this.size * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t))),
    );
    return t < 1;
  }
}
const starOf = (inner: number, outer: number) =>
  glow(() => {
    const kit = new Kit();
    kit.around(6, (k, i) => {
      for (const s of sides)
        k.cone(
          [0, 0, 0],
          0.22,
          i % 2 ? 1 : 0.7,
          i % 2 ? outer : inner,
          [0, 0, -Math.PI / 2 + s * 0.55],
          4,
        );
    });
    return kit;
  });
export const whiteStar = starOf(0xffffff, 0xffe9a8);
export const fireStar = starOf(0xffe36a, 0xff8a2a);

export interface FlightPlan {
  readonly model: Object3D;
  readonly start: Vector3;
  readonly shot: Launch;
  readonly release: number;
  readonly arc: number;
  readonly endHeight: number;
  /** Whether it goes after a moving dino. */
  readonly homing: boolean;
  readonly pose: (model: Object3D, ahead: Vector3, age: number, progress: number) => void;
  readonly fly?: (at: Vector3, seconds: number) => void;
  readonly hit: (at: Vector3, ahead: Vector3) => void;
}
export class Flight implements Effect {
  readonly model = new Group();
  private readonly plan: FlightPlan;
  private readonly end: Vector3;
  private age = 0;

  constructor(plan: FlightPlan) {
    this.plan = plan;
    this.end = toScene(plan.shot.to, plan.endHeight);
    this.model.add(plan.model);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { shot, release, start, arc, endHeight, homing, pose, fly, hit } = this.plan;
    const target = homing ? shot.follow() : null;
    if (target) this.end.copy(toScene(target, endHeight));
    const flying = this.age - release;
    this.model.visible = flying >= 0;
    const progress = clamp(flying / Math.max(0.01, shot.duration - release), 0, 1);
    const pointAt = (t: number) =>
      start
        .clone()
        .lerp(this.end, t)
        .add(new Vector3(0, arc * 4 * t * (1 - t), 0));
    this.model.position.copy(pointAt(progress));
    const ahead = pointAt(progress + 0.01)
      .sub(pointAt(progress - 0.01))
      .normalize();
    pose(this.model, ahead, Math.max(0, flying), progress);
    if (flying > 0) fly?.(this.model.position, seconds);
    if (progress < 1) return true;
    hit(this.end.clone(), ahead);
    return false;
  }
}
/** Points along its flight, and rolls around it. */
export const point =
  (roll = 0) =>
  (model: Object3D, ahead: Vector3, age: number) => {
    model.quaternion.setFromUnitVectors(X, ahead).multiply(turn.setFromAxisAngle(X, age * roll));
  };
/** Rolls forwards through the air. */
export const roll = (speed: number) => (model: Object3D, ahead: Vector3, age: number) => {
  model.quaternion.setFromAxisAngle(UP.clone().cross(ahead).normalize(), age * speed);
};

/** A trail with a point every so many tiles, so that it has no gaps at any speed. */
export function trail(
  effects: Effects,
  spec: PuffSpec,
  spacing: number,
  most: number,
  jitter = 0,
  rise = 0,
) {
  const puffs = new Puffs(spec, most);
  effects.add(puffs);
  let last: Vector3 | null = null;
  return {
    follow(at: Vector3) {
      last ??= at.clone();
      const steps = Math.floor(last.distanceTo(at) / spacing);
      for (let i = 1; i <= steps; i++) {
        const p = last.clone().lerp(at, i / steps);
        p.add(new Vector3().randomDirection().multiplyScalar(jitter * Math.random()));
        puffs.emit(
          p,
          new Vector3()
            .randomDirection()
            .multiplyScalar(jitter * 3)
            .setY(rise * Math.random()),
          0.7 + Math.random() * 0.5,
        );
      }
      if (steps > 0) last = at.clone();
    },
    end: () => puffs.finish(),
  };
}

export const DINO = 0.42;

// Spears. They point along +x, about 0.7 long.
export const flintSpear = once(() => {
  const kit = new Kit().log([-0.34, 0, 0], [0.26, 0, 0], 0.028, C.paleWood, {
    sides: 6,
    cap: C.cut,
  });
  kit.leaf([0.2, 0, 0], [0.45, 0, 0], [0, 0, 1], 0.14, C.darkStone, 0xb9b5ad, 0.45);
  kit.winding([0.17, 0, 0], [0.25, 0, 0], 0.042, 3, C.red);
  for (const s of sides)
    kit.leaf([-0.22, 0, 0], [-0.4, s * 0.075, 0], [0, 1, 0], 0.07, C.teal, C.cream);
  for (const s of sides)
    kit.leaf([-0.22, 0, 0], [-0.4, 0, s * 0.075], [0, 0, 1], 0.07, C.teal, C.cream);
  return kit;
});
const torchSpear = once(() =>
  new Kit()
    .log([-0.36, 0, 0], [0.24, 0, 0], 0.03, C.darkWood, { sides: 6, cap: C.cut })
    .log([0.14, 0, 0], [0.3, 0, 0], 0.06, C.dark, { sides: 7 })
    .winding([-0.05, 0, 0], [0.05, 0, 0], 0.04, 3),
);
const torchFlame = glow(() => {
  const kit = new Kit().ball([0.3, 0, 0], 0.085, 0xffd84a, [1.2, 1, 1]);
  kit.cone([0.26, 0, 0], 0.095, 0.32, 0xff7a1f, [0, 0, Math.PI / 2 - 0.25], 6);
  return kit.cone([0.28, 0, 0], 0.07, 0.24, 0xffa632, [0, 0.4, Math.PI / 2 + 0.2], 6);
});
export const harpoon = once(() => {
  const kit = new Kit().bend(
    [
      [-0.36, 0, 0],
      [0, 0.012, 0],
      [0.3, 0, 0],
    ],
    (t) => 0.026 + 0.012 * t,
    (t) => (Math.floor(t * 9) % 4 === 1 ? C.red : C.bone),
    6,
  );
  kit.cone([0.28, 0, 0], 0.05, 0.2, 0xffffff, [0, 0, -Math.PI / 2], 5);
  for (let i = 0; i < 3; i++)
    for (const s of sides)
      kit.leaf(
        [0.26 - i * 0.09, 0, 0],
        [0.17 - i * 0.09, s * 0.1, 0],
        [1, 0, 0],
        0.05,
        C.bone,
        C.boneShade,
        0.6,
      );
  return kit
    .ball([-0.38, 0.03, 0], 0.05, C.bone, [1, 1, 1], 0)
    .ball([-0.38, -0.03, 0], 0.05, C.bone, [1, 1, 1], 0);
});
const dart = once(() => {
  const kit = new Kit().log([-0.2, 0, 0], [0.16, 0, 0], 0.02, C.paleWood, { sides: 5 });
  kit.cone([0.14, 0, 0], 0.045, 0.14, C.dark, [0, 0, -Math.PI / 2], 4);
  kit.around(1, (k) => k.leaf([-0.08, 0, 0], [-0.32, 0.06, 0], [0, 1, 0], 0.09, C.red, C.yellow));
  return kit
    .leaf([-0.08, 0, 0], [-0.32, -0.05, 0.05], [0, 1, 1], 0.09, C.teal, C.cream)
    .leaf([-0.08, 0, 0], [-0.32, -0.05, -0.05], [0, 1, -1], 0.09, C.orange, C.cream);
});
const dartFan = () => {
  const all = [-1, 0, 1].map((i) => {
    const one = dart();
    one.position.set(i === 0 ? 0.05 : -0.03, i === 0 ? 0.05 : -0.02, i * 0.075);
    one.rotation.y = -i * 0.12;
    return one;
  });
  return group(...all);
};

export const straight = { arc: 0.16, endHeight: DINO, homing: true } as const;

export const spearShots: readonly ShotOption[] = [
  {
    name: 'Flint spear',
    note: 'A classic spear with a stone tip and blue feathers. A thin pale streak behind it, wood splinters on a hit.',
    create: flintSpear,
    launch(effects, shot, start, release) {
      const streak = trail(
        effects,
        { colors: [0xfffbe6, 0xf6ead0], size: 0.026, life: 0.16, glow: true },
        0.06,
        90,
      );
      effects.add(
        new Flight({
          ...straight,
          model: flintSpear(),
          start,
          shot,
          release,
          pose: point(),
          fly: streak.follow,
          hit: (at) => {
            streak.end();
            effects.add(new Flash(at, 0.3, whiteStar));
            burst(
              effects,
              at,
              {
                colors: [C.paleWood, C.cut, C.darkWood],
                mixed: true,
                size: 0.04,
                life: 0.45,
                gravity: 7,
                shape: 'splinter',
              },
              9,
              1.5,
              2,
            );
          },
        }),
      );
    },
  },
  {
    name: 'Fire spear',
    note: 'A burning tip with a tail of flames and smoke, and a small blaze on a hit. The brightest, but only for show.',
    create: () => group(torchSpear(), torchFlame()),
    launch(effects, shot, start, release) {
      const fire = trail(
        effects,
        {
          colors: [0xffe36a, 0xff9a2a, 0xf07a2a, 0x9a8f88],
          size: 0.075,
          life: 0.3,
          grow: 0.2,
        },
        0.07,
        80,
        0.03,
        0.7,
      );
      effects.add(
        new Flight({
          ...straight,
          model: group(torchSpear(), torchFlame()),
          start,
          shot,
          release,
          pose: point(),
          fly: fire.follow,
          hit: (at) => {
            fire.end();
            effects.add(new Flash(at, 0.36, fireStar));
            burst(
              effects,
              at,
              {
                colors: [0xffe36a, 0xff9a2a, 0xf07a2a, 0x9a8f88],
                size: 0.1,
                life: 0.42,
                drag: 4,
                grow: 0.3,
              },
              11,
              1.5,
              1.9,
            );
            burst(
              effects,
              at,
              { colors: [0xffe36a, 0xff8a2a], size: 0.028, life: 0.5, glow: true, gravity: 6 },
              8,
              1.9,
              2.6,
            );
          },
        }),
      );
    },
  },
  {
    name: 'Bone harpoon',
    note: 'Barbed bone with red bands that drills through the air in a spiral. Hits with a white ring and bone chips.',
    create: harpoon,
    launch(effects, shot, start, release) {
      const spiral = trail(
        effects,
        { colors: [0xffffff, 0xf3ead2], size: 0.022, life: 0.2, glow: true },
        0.03,
        150,
      );
      let angle = 0;
      effects.add(
        new Flight({
          ...straight,
          model: harpoon(),
          start,
          shot,
          release,
          pose: point(38),
          fly: (at, seconds) => {
            angle += seconds * 70;
            spiral.follow(
              at.clone().add(new Vector3(0, Math.cos(angle) * 0.085, Math.sin(angle) * 0.085)),
            );
          },
          hit: (at) => {
            spiral.end();
            effects.add(new Flash(at, 0.34, whiteStar));
            effects.add(
              new Mark(at, 'ring', 0xffffff, { radius: 0.42, life: 0.26, opacity: 0.9 }, DINO),
            );
            burst(
              effects,
              at,
              {
                colors: [C.bone, 0xffffff, C.red],
                mixed: true,
                size: 0.042,
                life: 0.42,
                gravity: 7,
                shape: 'chip',
              },
              10,
              1.7,
              2,
            );
          },
        }),
      );
    },
  },
  {
    name: 'Three darts',
    note: 'A handful of short feathered darts that fan out and meet at the dino. Bright feathers drift down after a hit.',
    create: dartFan,
    launch(effects, shot, start, release) {
      const model = group(dart(), dart(), dart());
      const streak = trail(
        effects,
        { colors: [0xffe6bd, 0xffd84a], size: 0.02, life: 0.12, glow: true },
        0.06,
        90,
      );
      effects.add(
        new Flight({
          ...straight,
          model,
          start,
          shot,
          release,
          pose: (holder, ahead, age, progress) => {
            point()(holder, ahead, age);
            model.children.forEach((each, i) => {
              const side = i - 1;
              const wide = Math.sin(Math.PI * clamp(progress, 0, 1));
              each.position.set(
                side ? -0.05 : 0.08,
                side ? 0 : 0.12 * wide,
                side * (0.05 + 0.26 * wide),
              );
              each.rotation.y = -side * 0.5 * Math.cos(Math.PI * progress);
            });
          },
          fly: streak.follow,
          hit: (at) => {
            streak.end();
            for (const i of [-1, 0, 1])
              effects.add(
                new Flash(
                  at.clone().add(new Vector3(i * 0.13, i ? 0 : 0.14, -i * 0.13)),
                  0.17,
                  whiteStar,
                ),
              );
            burst(
              effects,
              at,
              {
                colors: [C.red, C.teal, C.yellow, C.orange],
                mixed: true,
                size: 0.038,
                life: 0.8,
                gravity: 1.6,
                drag: 3,
                shape: 'feather',
              },
              8,
              1.6,
              2.2,
            );
          },
        }),
      );
    },
  },
];

// Stones, with a radius of about 0.17.
export const boulder = once(() => {
  const kit = new Kit().rock([0, 0, 0], 0.19, C.stone, { seed: 7, rough: 0.3, moss: 0.55 });
  return kit.rock([0.1, -0.06, 0.08], 0.09, C.darkStone, { seed: 3, fine: 0 });
});
const ember = once(() => new Kit().rock([0, 0, 0], 0.165, 0x3a2f33, { seed: 5, rough: 0.35 }));
const emberGlow = glow(() => {
  const kit = new Kit().rock([0, 0, 0], 0.15, 0xffa02f, { seed: 9, rough: 0.05 });
  for (const [x, y, z] of [
    [1, 0.6, 0.2],
    [-0.8, 0.7, 0.5],
    [0.1, 1, -0.5],
    [0.3, 0.8, 0.9],
  ] as const) {
    kit.cone([x * 0.08, y * 0.06, z * 0.08], 0.075, 0.25, 0xff7a1f, [z * 0.4, 0, -x * 0.4], 5);
  }
  return kit;
});
export const pebble = once(() => new Kit().rock([0, 0, 0], 0.095, C.stone, { seed: 4, moss: 0.6 }));
export const netting = once(() => {
  const kit = new Kit();
  for (const a of [0, 1.05, 2.1]) kit.ring([0, 0, 0], 0.185, 0.013, C.rope, [0, a, 0]);
  return kit.ring([0, 0, 0], 0.185, 0.013, C.rope);
});
export const cluster = [
  [0, 0.09, 0],
  [0.09, 0, 0.05],
  [-0.07, 0.01, 0.08],
  [0, -0.08, -0.02],
  [-0.05, 0.02, -0.09],
  [0.06, 0.02, -0.08],
] as const;
export const netOfStones = () =>
  group(
    netting(),
    ...cluster.map((at) => {
      const one = pebble();
      one.position.set(at[0], at[1], at[2]);
      return one;
    }),
  );
const spikyFruit = once(() => {
  const kit = new Kit().ball([0, 0, 0], 0.155, 0x7f9a2f);
  for (let i = 0; i < 34; i++) {
    // Spread evenly over a ball.
    const y = 1 - (2 * (i + 0.5)) / 34;
    const [r, a] = [Math.sqrt(1 - y * y), i * 2.4];
    const out = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    kit.log(
      out.clone().multiplyScalar(0.14).toArray(),
      out.multiplyScalar(0.225).toArray(),
      0.034,
      i % 3 ? 0xa3b83c : 0x8fa835,
      { r2: 0.003, sides: 4 },
    );
  }
  return kit.log([0, 0.15, 0], [0.03, 0.27, 0], 0.025, C.darkWood, { sides: 5 });
});

export const lobbed = { arc: 1.25, endHeight: 0.15, homing: false } as const;
export const dust: PuffSpec = {
  colors: [0xe6cfa3, 0xd9bd8a],
  size: 0.17,
  life: 0.7,
  drag: 4.5,
  grow: 0.15,
};
export const ground = (at: Vector3) => at.clone().setY(0.05);

export const stoneShots: readonly ShotOption[] = [
  {
    name: 'Mossy boulder',
    note: 'One of the boulders from the map. Lands with a thump: dust all over the hit area, grit and a dark dent.',
    create: boulder,
    launch(effects, shot, start, release) {
      const crumbs = trail(
        effects,
        { colors: [0xd9c7a2, 0xb9a783], size: 0.04, life: 0.35 },
        0.14,
        40,
        0.04,
      );
      effects.add(
        new Flight({
          ...lobbed,
          model: boulder(),
          start,
          shot,
          release,
          pose: roll(11),
          fly: crumbs.follow,
          hit: (at) => {
            crumbs.end();
            effects.add(
              new Mark(at, 'disc', 0xfff3c4, {
                radius: shot.splashRadius,
                life: 0.5,
                opacity: 0.5,
              }),
            );
            effects.add(
              new Mark(at, 'disc', 0x6b4a2c, { radius: 0.32, life: 1.3, opacity: 0.6 }, 0.034),
            );
            burst(effects, ground(at), dust, 14, 4.2 * shot.splashRadius, 0.9);
            burst(
              effects,
              ground(at),
              {
                colors: [C.stone, C.darkStone, C.moss],
                mixed: true,
                size: 0.06,
                life: 0.75,
                gravity: 8,
                shape: 'chip',
              },
              11,
              1.7,
              3.6,
            );
          },
        }),
      );
    },
  },
  {
    name: 'Fireball',
    note: 'Burning pitch with a tail of fire and smoke. Bursts into a ball of flames and leaves scorched ground.',
    create: () => group(ember(), emberGlow()),
    launch(effects, shot, start, release) {
      const fire = trail(
        effects,
        {
          colors: [0xffe36a, 0xff9a2a, 0xe8702a, 0x857a74, 0xa79d96],
          size: 0.13,
          life: 0.55,
          grow: 0.35,
        },
        0.085,
        70,
        0.04,
        0.8,
      );
      effects.add(
        new Flight({
          ...lobbed,
          model: group(ember(), emberGlow()),
          start,
          shot,
          release,
          pose: roll(7),
          fly: fire.follow,
          hit: (at) => {
            fire.end();
            effects.add(
              new Mark(at, 'disc', 0x2b1c16, {
                radius: shot.splashRadius * 0.75,
                life: 1.4,
                opacity: 0.55,
              }),
            );
            effects.add(
              new Mark(
                at,
                'ring',
                0xffb13d,
                { radius: shot.splashRadius, life: 0.45, opacity: 0.95 },
                0.036,
              ),
            );
            effects.add(new Flash(ground(at), 0.75, fireStar));
            burst(
              effects,
              ground(at),
              {
                colors: [0xfff0a0, 0xffa632, 0xf07a2a, 0x8a7f78],
                size: 0.2,
                life: 0.62,
                drag: 4,
                grow: 0.25,
              },
              18,
              3.8 * shot.splashRadius,
              2.6,
            );
            burst(
              effects,
              ground(at),
              { colors: [0xffe36a, 0xff8a2a], size: 0.035, life: 0.8, glow: true, gravity: 6 },
              12,
              1.9,
              4,
            );
          },
        }),
      );
    },
  },
  {
    name: 'Net of stones',
    note: 'A net that comes apart in the air, so that six stones rain over the hit area. Best shows that it hits many.',
    create: netOfStones,
    launch(effects, shot, start, release) {
      const stones = cluster.map(() => pebble());
      const net = netting();
      const model = group(net, ...stones);
      const reach = shot.splashRadius * 0.62;
      const spots = cluster.map((_, i) => {
        const a = (i / cluster.length) * 2 * Math.PI + 0.5;
        return new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(i % 2 ? reach : reach * 0.6);
      });
      effects.add(
        new Flight({
          ...lobbed,
          endHeight: 0.09,
          model,
          start,
          shot,
          release,
          pose: (holder, _ahead, age, progress) => {
            holder.quaternion.identity();
            const apart = smoothstep(progress, 0.25, 1);
            net.scale.setScalar(Math.max(0.01, 1 + apart * 1.6));
            net.visible = apart < 0.35;
            stones.forEach((stone, i) => {
              const [x, y, z] = cluster[i] ?? [0, 0, 0];
              stone.position.set(x, y, z).multiplyScalar(1 - apart);
              stone.position.addScaledVector(spots[i] as Vector3, apart);
              stone.rotation.set(age * (8 + i), age * 5, i);
            });
          },
          hit: (at) => {
            effects.add(
              new Mark(at, 'disc', 0xfff3c4, {
                radius: shot.splashRadius,
                life: 0.45,
                opacity: 0.42,
              }),
            );
            for (const spot of spots) {
              const place = at.clone().add(spot);
              effects.add(
                new Mark(place, 'disc', 0x6b4a2c, { radius: 0.15, life: 1.1, opacity: 0.6 }, 0.034),
              );
              burst(effects, ground(place), { ...dust, size: 0.11, life: 0.55 }, 5, 1.5, 1.1);
              burst(
                effects,
                ground(place),
                {
                  colors: [C.stone, C.darkStone],
                  mixed: true,
                  size: 0.045,
                  life: 0.6,
                  gravity: 8,
                  shape: 'chip',
                },
                4,
                1,
                3,
              );
            }
          },
        }),
      );
    },
  },
  {
    name: 'Spiky fruit',
    note: 'A huge thorny jungle fruit that bursts into yellow pulp and flying thorns. The funniest one.',
    create: spikyFruit,
    launch(effects, shot, start, release) {
      const juice = trail(
        effects,
        { colors: [0xffe36a, 0xe8c23a], size: 0.032, life: 0.4, gravity: 3 },
        0.16,
        40,
        0.05,
      );
      effects.add(
        new Flight({
          ...lobbed,
          model: spikyFruit(),
          start,
          shot,
          release,
          pose: roll(9),
          fly: juice.follow,
          hit: (at) => {
            juice.end();
            effects.add(
              new Mark(
                at,
                'ring',
                0xffe98a,
                { radius: shot.splashRadius, life: 0.4, opacity: 0.8 },
                0.036,
              ),
            );
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * 2 * Math.PI;
              const far = i === 0 ? 0 : shot.splashRadius * (0.35 + 0.45 * ((i * 0.618) % 1));
              const place = at.clone().add(new Vector3(Math.cos(a) * far, 0, Math.sin(a) * far));
              effects.add(
                new Mark(
                  place,
                  'disc',
                  i % 2 ? 0xf5c832 : 0xffdf5a,
                  { radius: i ? 0.17 : 0.42, life: 1.5, opacity: 0.95 },
                  0.031 + i * 0.0006,
                ),
              );
            }
            burst(
              effects,
              ground(at),
              {
                colors: [0xffdf5a, 0xf5c832, 0xfff0a0],
                mixed: true,
                size: 0.085,
                life: 0.7,
                gravity: 8,
              },
              18,
              2.4 * shot.splashRadius,
              3.4,
            );
            burst(
              effects,
              ground(at),
              {
                colors: [0x7f9a2f, 0xa3b83c],
                mixed: true,
                size: 0.045,
                life: 0.8,
                gravity: 7,
                shape: 'splinter',
              },
              12,
              2.2,
              3.8,
            );
          },
        }),
      );
    },
  },
];
