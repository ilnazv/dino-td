import {
  DodecahedronGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { DinoRig, Pose } from './rig';

const { PI, sin, cos, min, max, exp } = Math;
/** From 0 to 1 between two moments. */
const during = (age: number, from: number, until: number) =>
  MathUtils.clamp((age - from) / (until - from), 0, 1);
const ease = (t: number) => t * t * (3 - 2 * t);

interface Frame {
  /** Forwards, and the height of its middle above where that normally is. */
  readonly x?: number;
  readonly up?: number;
  readonly roll?: number;
  readonly pitch?: number;
  readonly yaw?: number;
  /** Its height and its width. */
  readonly squash?: readonly [number, number];
  readonly pose: Pose;
  /** Angles of thigh, knee and foot. Without it, its feet stay where they are. */
  readonly legs?: (i: number) => readonly [number, number, number];
}

export interface Defeat {
  readonly name: string;
  readonly note: string;
  /** Seconds until it lies still. */
  readonly down: number;
  /** When dust flies up, how much of it, and how far ahead. */
  readonly dust: readonly (readonly [at: number, size: number, ahead: number])[];
  /** Whether it is gone at the end instead of sinking into the ground. */
  readonly vanishes?: boolean;
  readonly frame: (age: number, rig: DinoRig, side: number) => Frame;
}

const LIE = 0.3;
const SINK = 0.35;

/** Tips over sideways, kicks once, and its head and tail flop down last. */
const topple = (seconds: number, note: string): Defeat => ({
  name: 'Topple',
  note,
  down: seconds + 0.25,
  dust: [[seconds, 0.35, 0]],
  frame: (age, { spec }, side) => {
    const t = min(1, age / seconds);
    const bounce = 0.12 * sin(PI * during(age, seconds, seconds + 0.2));
    const flop = ease(during(age, seconds * 0.7, seconds + 0.22));
    const kick =
      0.5 * sin(during(age, seconds * 0.5, seconds + 0.5) * 3 * PI) * exp(-3 * during(age, 0, 1.2));
    return {
      up: MathUtils.lerp(0, spec.halfWidth - spec.middle, t ** 2) + bounce * 0.4,
      roll: side * (PI / 2) * t ** 2 - side * bounce,
      pose: {
        neck: 0.35 * sin(PI * t) - 0.35 * flop,
        neckYaw: side * 0.28 * (1 - flop) * t,
        head: 0.3 * t,
        jaw: 0.6 * t,
        arms: [0.6 * t, 0.9 * t],
        tail: () => [-side * 0.25 * (t - flop), 0.15 * sin(PI * t)],
      },
      legs: (i) => [0.5 - 0.35 * flop + (i % 2 ? -kick : kick), 1.1 - 0.4 * flop + kick, -0.6 * t],
    };
  },
});

/** Thrown into the air. */
const flip = (note: string, high: number, seconds: number): Defeat => ({
  name: 'Backflip',
  note,
  down: seconds + 0.3,
  dust: [[seconds, 0.4, -0.45]],
  frame: (age, { spec }) => {
    const t = min(1, age / seconds);
    const twitch =
      0.35 * sin(age * 38) * exp(-5 * max(0, age - seconds)) * during(age, seconds, seconds + 0.05);
    const land = during(age, seconds, seconds + 0.2);
    return {
      x: -0.5 * t,
      up:
        (spec.halfWidth + 0.03 - spec.middle) * t ** 2 +
        high * 4 * t * (1 - t) +
        0.06 * sin(PI * land),
      pitch: PI * ease(t) * 1.02,
      pose: {
        neck: 0.3 * sin(PI * t) - 1.4 * t ** 2,
        head: 0.3 * sin(PI * t) + 1.2 * t ** 2,
        jaw: 0.7 * t,
        arms: [-1.6 * t + twitch, -1.2 * t - twitch],
        tail: (i) => [0.2 * sin(age * 9 - i), -0.35 * sin(PI * t) + 0.1 * t],
      },
      legs: (i) => [
        0.6 - 0.4 * t + (i % 2 ? twitch : -twitch) + 0.5 * sin(age * 16 + i * 2) * (1 - t),
        1 - 0.1 * t + twitch,
        -0.4,
      ],
    };
  },
});

/** Sways with a spinning head, then its knees give way. */
const faint = (drop: number, note: string): Defeat => ({
  name: 'Dizzy faint',
  note,
  down: 1,
  dust: [[0.68, 0.3, 0]],
  frame: (age) => {
    const dizzy = sin(PI * during(age, 0, 0.6)) ** 0.5;
    const fall = during(age, 0.45, 0.68) ** 2;
    const flop = ease(during(age, 0.62, 0.92));
    return {
      pose: {
        y: -drop * fall + 0.025 * sin(PI * during(age, 0.68, 0.85)),
        roll: 0.22 * sin(age * 13) * dizzy + 0.1 * fall,
        neckYaw: 0.55 * cos(age * 15) * dizzy,
        neck: 0.3 * sin(age * 15) * dizzy + 0.35 * fall * (1 - flop) - 1.15 * flop,
        head: 0.2 * dizzy + 0.7 * flop,
        headRoll: 0.4 * sin(age * 15) * dizzy + 0.35 * flop,
        jaw: 0.3 + 0.2 * flop,
        arms: [0.8 * fall, 0.6 * fall],
        tail: () => [0.25 * sin(age * 11) * dizzy, 0.15 * fall * (1 - flop) - 0.12 * flop],
      },
    };
  },
});

/** Trips and slides on its belly. */
const skid = (drop: number): Defeat => ({
  name: 'Face-first skid',
  note: 'Trips in full run and slides along on its chin in a trail of dust.',
  down: 0.95,
  dust: [
    [0.22, 0.25, 0.35],
    [0.36, 0.22, 0.65],
    [0.52, 0.18, 0.85],
  ],
  frame: (age) => {
    const trip = during(age, 0, 0.24);
    const slide = 1 - (1 - during(age, 0, 0.85)) ** 2.4;
    const settle = ease(during(age, 0.6, 0.95));
    return {
      x: 1.05 * slide,
      up: -drop * trip ** 2 + 0.1 * sin(PI * trip),
      pitch: -0.42 * sin(PI * during(age, 0, 0.6)) - 0.05,
      yaw: 0.35 * ease(during(age, 0.2, 0.85)),
      pose: {
        neck: -0.75 * trip - 0.3 * settle,
        head: 0.75 * trip + 0.15 * settle,
        jaw: 0.5 * trip * (1 - settle) + 0.12,
        arms: [-1.3 * trip, -1.5 * trip],
        tail: (i) => [
          0.2 * sin(age * 10 - i),
          0.5 * sin(PI * during(age, 0.05, 0.7)) - 0.08 * settle,
        ],
      },
      legs: (i) => [
        0.5 - 1.75 * trip - 0.12 * i,
        1.1 - 0.75 * trip + 0.35 * sin(PI * during(age, 0.15, 0.7)),
        -1.3 * trip,
      ],
    };
  },
});

const poof: Defeat = {
  name: 'Poof',
  note: 'Squashes flat, springs up and bursts into a puff of dust. Quickest to clear a crowd.',
  down: 0.42,
  dust: [[0.3, 0.42, 0]],
  vanishes: true,
  frame: (age) => {
    const flat = sin(PI * during(age, 0, 0.2));
    const pop = during(age, 0.2, 0.42);
    const tall = 1 - 0.5 * flat + 0.45 * sin(PI * min(1, pop * 1.4));
    const size = 1 - ease(during(pop, 0.35, 1));
    return {
      up: 0.35 * pop - 0.18 * flat,
      yaw: 5 * pop ** 2,
      squash: [max(0.01, tall * size), max(0.01, (1 + 0.35 * flat) * size)],
      pose: { jaw: 0.7, neck: 0.3 * pop, arms: [-1.4 * pop, -1.4 * pop] },
    };
  },
};

const kneel: Defeat = {
  name: 'Bow out',
  note: 'The front knees give way, then the back ones, and last its heavy head hits the ground.',
  down: 1.05,
  dust: [
    [0.35, 0.3, 0.35],
    [0.62, 0.35, -0.3],
    [0.88, 0.3, 0.75],
  ],
  frame: (age) => {
    const front = during(age, 0.05, 0.35) ** 2;
    const rear = during(age, 0.4, 0.62) ** 2;
    const head = during(age, 0.6, 0.88) ** 2;
    return {
      pose: {
        y: -0.1 * front - 0.14 * rear,
        x: 0.05 * front,
        pitch: -0.24 * front + 0.24 * rear,
        roll: 0.07 * rear,
        neck: 0.32 * front - 0.42 * head + 0.05 * sin(PI * during(age, 0.88, 1.05)),
        headRoll: 0.2 * head,
        jaw: 0.4 * front * (1 - head),
        tail: () => [0.1 * sin(age * 9), 0.35 * front - 0.5 * rear],
      },
    };
  },
};

const rollOver: Defeat = {
  name: 'Belly up',
  note: 'Rolls right over onto its back and lies there rocking, feet in the air.',
  down: 1.2,
  dust: [
    [0.42, 0.35, 0],
    [0.72, 0.4, 0],
  ],
  frame: (age, { spec }, side) => {
    const half = during(age, 0, 0.42) ** 2;
    const rest = ease(during(age, 0.42, 0.75));
    const rock =
      0.2 * sin((age - 0.75) * 14) * exp(-4 * max(0, age - 0.75)) * during(age, 0.75, 0.8);
    const paddle = 0.4 * sin(age * 22) * (1 - during(age, 0.8, 1.2)) * half;
    return {
      up: (spec.halfWidth - 0.02 - spec.middle) * half,
      roll: side * ((PI / 2) * (half + rest) + rock),
      pose: {
        neck: 0.25 * rest,
        head: 0.2 * rest,
        jaw: 0.5 * half,
        tail: () => [side * 0.2 * half, -0.1],
      },
      legs: (i) => [
        0.1 + (i % 2 ? paddle : -paddle),
        0.35 * half + 0.15 + paddle * 0.5,
        -0.3 * half,
      ],
    };
  },
};

export const compyDefeats = [
  flip('A hit sends it spinning through the air. It lands on its back, feet twitching.', 0.42, 0.5),
  faint(0.25, 'Sways with a spinning head until its knees give way.'),
  poof,
];
export const raptorDefeats = [
  skid(0.33),
  faint(0.31, 'Staggers with a spinning head, buckles, and its neck flops down last.'),
  topple(0.4, 'Closest to today’s: falls on its side, with kicking legs and a head that flops.'),
];
export const triceratopsDefeats = [
  kneel,
  rollOver,
  topple(0.6, 'Closest to today’s: falls on its side with a thud, and kicks once.'),
];

const puffShape = new DodecahedronGeometry(1);
const puffPaint = new MeshStandardMaterial({ color: 0xe6cfa3, flatShading: true });
const PUFF_SECONDS = 0.5;

/** A defeated dino, from the hit until it is out of sight. Takes it over where it stands. */
export class DefeatShow {
  readonly model = new Group();
  private readonly rig: DinoRig;
  private readonly style: Defeat;
  private readonly side: number;
  private readonly start: Vector3;
  private readonly heading: Quaternion;
  private readonly puffs: { mesh: Mesh; at: number; size: number; from: Vector3; way: Vector3 }[] =
    [];
  private age = 0;

  constructor(rig: DinoRig, style: Defeat, side: number) {
    this.rig = rig;
    this.style = style;
    this.side = side;
    this.start = rig.model.position.clone();
    this.heading = rig.model.quaternion.clone();
    this.model.add(rig.model);
    const { scale } = rig.spec;
    for (const [at, size, ahead] of style.dust) {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * 2 * PI + at * 9;
        const mesh = new Mesh(puffShape, puffPaint);
        mesh.visible = false;
        const from = new Vector3(ahead * scale, 0.05, 0)
          .applyQuaternion(this.heading)
          .add(this.start);
        const far = size * (i % 2 ? 1.25 : 0.85) * (0.6 + scale * 0.5);
        this.puffs.push({
          mesh,
          at,
          size: size * scale * (i % 3 ? 0.26 : 0.36),
          from,
          way: new Vector3(cos(angle) * far, 0.16, sin(angle) * far),
        });
        this.model.add(mesh);
      }
    }
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { rig, style, age } = this;
    const { scale, middle, halfWidth } = rig.spec;
    const {
      x = 0,
      up = 0,
      roll = 0,
      pitch = 0,
      yaw = 0,
      squash = [1, 1],
      pose,
      legs,
    } = style.frame(age, rig, this.side);
    rig.pose(pose);
    if (legs) rig.dangle(legs);
    else rig.stand();
    const turn = this.heading
      .clone()
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw))
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), pitch))
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), roll));
    // It turns around its middle.
    const centre = new Vector3(0, middle * scale, 0);
    rig.model.scale.set(scale * squash[1], scale * squash[0], scale * squash[1]);
    const sunk = style.vanishes ? 0 : during(age, style.down + LIE, style.down + LIE + SINK);
    rig.model.quaternion.copy(turn);
    rig.model.position
      .copy(new Vector3(x * scale, 0, 0).applyQuaternion(this.heading))
      .add(this.start)
      .add(centre)
      .sub(centre.clone().multiplyScalar(squash[0]).applyQuaternion(turn));
    rig.model.position.y += up * scale - (2 * halfWidth + 0.35) * scale * sunk ** 2;
    let dusty = false;
    for (const { mesh, at, size, from, way } of this.puffs) {
      const life = (age - at) / PUFF_SECONDS;
      mesh.visible = life > 0 && life < 1;
      if (life < 1) dusty = true;
      if (!mesh.visible) continue;
      const out = 1 - (1 - life) ** 3;
      mesh.position.copy(from).addScaledVector(way, out);
      mesh.rotation.set(life * 2, way.x * 9, 0);
      mesh.scale.setScalar(size * sin(PI * min(1, life * 0.85 + 0.15)));
    }
    return dusty || age < style.down + (style.vanishes ? 0 : LIE + SINK);
  }
}
