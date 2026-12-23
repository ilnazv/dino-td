/** How dinos walk. Poses are in radians, and in lengths before scaling. */

/** Everything but the legs, which follow from it. Anything left out is 0. */
export interface Pose {
  /** Moves the body forwards and up. */
  readonly x?: number;
  readonly y?: number;
  readonly roll?: number;
  /** Positive lifts the front, and so it does for the neck and the head. */
  readonly pitch?: number;
  readonly yaw?: number;
  readonly neck?: number;
  readonly neckYaw?: number;
  readonly head?: number;
  readonly headRoll?: number;
  /** How far the mouth is open. */
  readonly jaw?: number;
  /** How far each arm swings back. */
  readonly arms?: readonly [number, number];
  /** For each part of the tail, how far it bends sideways and up. */
  readonly tail?: (part: number) => readonly [number, number];
}

export interface Walk {
  /** Furthest a foot reaches forwards and back. */
  readonly reach: number;
  /** Share of the cycle a foot spends on the ground. */
  readonly planted: number;
  /** How high a foot is lifted. */
  readonly lift: number;
  /** When in the cycle each foot lands, from 0 to 1. */
  readonly lands: readonly number[];
  /** Poses it after a number of cycles. */
  readonly pose: (cycles: number) => Pose;
}

const { PI, cos, max, sin } = Math;

/** Is 1 whenever `cycles` is whole, and -1 halfway between. */
const wave = (cycles: number) => cos(2 * PI * cycles);
/** The same a quarter of a cycle later. */
const late = (cycles: number) => sin(2 * PI * cycles);
/** Short bursts: 1 whenever `cycles` is whole, and mostly 0 in between. */
const burst = (cycles: number, sharp = 8) => max(0, wave(cycles)) ** sharp;

/** `middle` is whole when the first foot is right under the body, and half when the second is. */
function twoLegs(
  walk: Pick<Walk, 'reach' | 'planted' | 'lift'>,
  pose: (middle: number) => Pose,
): Walk {
  return { ...walk, lands: [0, 0.5], pose: (cycles) => pose(cycles - walk.planted / 2) };
}

/** Quick little steps. The body stays level, and the head pumps like a hen's. */
export const scurry = twoLegs({ reach: 0.15, planted: 0.42, lift: 0.1 }, (m) => ({
  y: -0.012 * wave(2 * m) - 0.01,
  pitch: -0.08,
  roll: 0.05 * wave(m),
  neck: -0.15 - 0.22 * wave(2 * m + 0.2),
  head: 0.2 + 0.22 * wave(2 * m + 0.2),
  jaw: 0.35 * burst(m / 4),
  arms: [0.2 * wave(2 * m), 0.2 * wave(2 * m + 0.3)],
  tail: (i) => [0.22 * late(m - i * 0.12), 0.08 * wave(2 * m - i * 0.15)],
}));

/** Low and stretched out. The head stays locked on its prey, and the tail balances. */
export const huntingSprint = twoLegs({ reach: 0.27, planted: 0.34, lift: 0.17 }, (m) => ({
  y: -0.015 - 0.028 * wave(2 * m),
  pitch: -0.14 + 0.03 * late(2 * m),
  roll: 0.05 * wave(m),
  yaw: 0.07 * late(m),
  neck: -0.3 + 0.03 * wave(2 * m),
  neckYaw: -0.06 * late(m),
  head: 0.42 - 0.03 * wave(2 * m),
  jaw: 0.03 + 0.35 * burst(m / 4),
  arms: [-0.5 + 0.15 * wave(m), -0.5 - 0.15 * wave(m)],
  tail: (i) => [0.1 * late(m - i * 0.1), 0.09 + 0.03 * wave(2 * m - i * 0.1)],
}));

/** One foot after another, with rolling shoulders and a head that sways low. */
export const heavyPlod: Walk = {
  reach: 0.13,
  planted: 0.64,
  lift: 0.09,
  // Hind left, front left, hind right, front right.
  lands: [0, 0.25, 0.5, 0.75],
  pose: (c) => ({
    y: -0.016 * wave(2 * c - 0.3),
    roll: 0.075 * wave(c - 0.3),
    yaw: 0.05 * late(c),
    pitch: 0.02 * wave(2 * c),
    neck: -0.05 + 0.05 * wave(2 * c - 0.1),
    neckYaw: 0.13 * late(c - 0.2),
    headRoll: -0.06 * wave(c - 0.3),
    jaw: 0.22 * burst(c / 2, 4),
    tail: (i) => [0.24 * late(c - i * 0.13), 0.03 * wave(2 * c)],
  }),
};
