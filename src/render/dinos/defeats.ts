import { MathUtils } from 'three';
import type { Pose } from './walks';

/** How dinos are defeated. `src/render/defeat.ts` plays these. */

const { PI, cos, exp, max, min, sin } = Math;
/** Goes from 0 to 1 between two moments. */
const during = (age: number, from: number, until: number) =>
  MathUtils.clamp((age - from) / (until - from), 0, 1);
const ease = (share: number) => MathUtils.smoothstep(share, 0, 1);

/** A dino's size before scaling: half its thickness on its side, and the height of its middle. */
export interface Size {
  readonly halfWidth: number;
  readonly middle: number;
  /** Whether it is in the air. */
  readonly flies: boolean;
}

/** One moment of a defeat. Lengths are before scaling, and angles are in radians. */
export interface Frame {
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
  /** Shown in the Playground. */
  readonly name: string;
  /** Seconds until it lies still. */
  readonly down: number;
  /** When dust flies up, how much of it, and how far ahead. */
  readonly dust: readonly (readonly [at: number, size: number, ahead: number])[];
  /** Whether it is gone at the end instead of sinking into the ground. */
  readonly vanishes?: boolean;
  /** `side` is 1 or -1, for the side it falls to. */
  readonly frame: (age: number, size: Size, side: number) => Frame;
}

/** Falls on its side and kicks once. Its head and tail flop down last. */
export const topple = (seconds: number): Defeat => ({
  name: 'Topple',
  down: seconds + 0.25,
  dust: [[seconds, 0.35, 0]],
  frame: (age, { halfWidth, middle }, side) => {
    const t = min(1, age / seconds);
    const bounce = 0.12 * sin(PI * during(age, seconds, seconds + 0.2));
    const flop = ease(during(age, seconds * 0.7, seconds + 0.22));
    const kick =
      0.5 * sin(during(age, seconds * 0.5, seconds + 0.5) * 3 * PI) * exp(-3 * during(age, 0, 1.2));
    return {
      up: MathUtils.lerp(0, halfWidth - middle, t ** 2) + bounce * 0.4,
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

/** Spins through the air and lands on its back, with twitching feet. */
export const backflip = (high: number, seconds: number): Defeat => ({
  name: 'Backflip',
  down: seconds + 0.3,
  dust: [[seconds, 0.4, -0.45]],
  frame: (age, { halfWidth, middle }) => {
    const t = min(1, age / seconds);
    const twitch =
      0.35 * sin(age * 38) * exp(-5 * max(0, age - seconds)) * during(age, seconds, seconds + 0.05);
    const land = during(age, seconds, seconds + 0.2);
    return {
      x: -0.5 * t,
      up: (halfWidth + 0.03 - middle) * t ** 2 + high * 4 * t * (1 - t) + 0.06 * sin(PI * land),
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

/** Sways with a spinning head until its knees give way. `drop` is how far its body falls. */
export const dizzyFaint = (drop: number): Defeat => ({
  name: 'Dizzy faint',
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

/** Trips and slides along on its chin, in a trail of dust. `drop` is how far its body falls. */
export const skid = (drop: number): Defeat => ({
  name: 'Face-first skid',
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

/** Squashes flat, springs up and bursts into dust. */
export const poof: Defeat = {
  name: 'Poof',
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

/** One wing gives out, and it spins down like a leaf until it lies flat on the ground. For dinos that fly. */
export const spinDown = (seconds: number): Defeat => ({
  name: 'Spin down',
  down: seconds + 0.3,
  dust: [[seconds, 0.5, 0]],
  frame: (age, { halfWidth, middle }, side) => {
    const t = min(1, age / seconds);
    const land = during(age, seconds, seconds + 0.25);
    const air = sin(PI * t);
    return {
      up: (halfWidth - middle) * t ** 1.8 + 0.05 * sin(PI * land),
      yaw: side * 4.5 * t,
      roll: side * 0.7 * air,
      pose: {
        neck: 0.4 * air - 0.3 * land,
        head: 0.3 * air,
        jaw: 0.6 * t,
        wings: [air - 0.02 - 0.05 * land, 0.5 * air - 0.03 * land],
        tail: () => [0, 0.5 * air],
      },
    };
  },
});

/** Folds its wings, falls head first and slides along on its belly. For dinos that fly. */
export const nosedive = (seconds: number): Defeat => ({
  name: 'Nosedive',
  down: seconds + 0.4,
  dust: [
    [seconds, 0.45, 0.7],
    [seconds + 0.15, 0.3, 0.9],
  ],
  frame: (age, { halfWidth, middle }, side) => {
    const t = min(1, age / seconds);
    const slide = 1 - (1 - during(age, seconds, seconds + 0.4)) ** 2;
    const dives = max(0, sin(PI * t)) ** 0.7;
    return {
      x: 0.6 * t + 0.3 * slide,
      up: (halfWidth - middle) * t ** 2,
      pitch: -0.95 * dives,
      roll: side * 0.25 * dives,
      pose: {
        neck: 0.35 * slide,
        jaw: 0.5 * t,
        wings: [0.75 * dives - 0.05 * slide, 0.55 * dives - 0.02 * slide],
        tail: () => [0, -0.3 * dives],
      },
    };
  },
});

/** Swells and is gone. What flies apart is drawn by what makes it burst. */
export const burstApart: Defeat = {
  name: 'Burst',
  down: 0.12,
  dust: [],
  vanishes: true,
  frame: (age) => {
    const t = during(age, 0, 0.12);
    const size = max(0.01, (1 + 0.5 * sin(PI * min(1, 1.3 * t))) * (1 - t ** 4));
    return { up: 0.1 * t, squash: [size, size], pose: { jaw: 0.8, neck: 0.3 * t } };
  },
};

/** The front knees give way, then the back ones, and last its heavy head drops. */
export const bowOut: Defeat = {
  name: 'Bow out',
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

/** Rolls onto its back and lies there rocking, feet in the air. */
export const bellyUp: Defeat = {
  name: 'Belly up',
  down: 1.2,
  dust: [
    [0.42, 0.35, 0],
    [0.72, 0.4, 0],
  ],
  frame: (age, { halfWidth, middle }, side) => {
    const half = during(age, 0, 0.42) ** 2;
    const rest = ease(during(age, 0.42, 0.75));
    const rock =
      0.2 * sin((age - 0.75) * 14) * exp(-4 * max(0, age - 0.75)) * during(age, 0.75, 0.8);
    const paddle = 0.4 * sin(age * 22) * (1 - during(age, 0.8, 1.2)) * half;
    return {
      up: (halfWidth - 0.02 - middle) * half,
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
