import type { Pose, Walk } from './rig';

const { PI, sin, cos, max, abs, tanh } = Math;
/** A wave that peaks when `cycles` is whole. */
const wave = (cycles: number) => cos(2 * PI * cycles);
/** Goes to one side, stays a moment, and jerks to the other, as birds look around. */
const glance = (cycles: number) => tanh(5 * sin(2 * PI * cycles));
/** Short bursts: 1 at every whole number, 0 in between. */
const burst = (cycles: number, sharp = 8) => max(0, wave(cycles)) ** sharp;

/** `m` is 0 when the first foot is right under the body, and 0.5 when the second is. */
function twoLegs(
  walk: Omit<Walk, 'pose' | 'lands'> & { lands?: readonly number[] },
  pose: (m: number) => Pose,
): Walk {
  return { lands: [0, 0.5], ...walk, pose: (c) => pose(c - walk.planted / 2) };
}

export const compyWalks: readonly Walk[] = [
  twoLegs(
    {
      name: 'Scurry',
      note: 'Quick little steps. The body stays level and the head pumps like a hen’s.',
      reach: 0.15,
      planted: 0.42,
      lift: 0.1,
    },
    (m) => ({
      y: -0.012 * wave(2 * m) - 0.01,
      pitch: -0.08,
      roll: 0.05 * wave(m),
      neck: -0.15 - 0.22 * wave(2 * m + 0.2),
      head: 0.2 + 0.22 * wave(2 * m + 0.2),
      jaw: 0.35 * burst(m / 4),
      arms: [0.2 * wave(2 * m), 0.2 * wave(2 * m + 0.3)],
      tail: (i) => [0.22 * sin(2 * PI * (m - i * 0.12)), 0.08 * wave(2 * m - i * 0.15)],
    }),
  ),
  twoLegs(
    {
      name: 'Hop',
      note: 'Bounces along on both feet, flapping its arms, with its tail whipping up and down.',
      reach: 0.17,
      planted: 0.36,
      lift: 0.2,
      lands: [0, 0.07],
    },
    (m) => {
      const air = 0.5 - 0.5 * wave(m);
      return {
        y: 0.24 * air ** 1.2 - 0.07,
        pitch: 0.14 * sin(2 * PI * m) - 0.05,
        neck: -0.18 * wave(m - 0.1),
        head: 0.12 * wave(m - 0.1),
        jaw: 0.4 * burst(m / 2 - 0.25),
        arms: [-0.9 * air, -0.9 * air],
        tail: (i) => [0, 0.32 * wave(m - 0.12 - i * 0.12)],
      };
    },
  ),
  twoLegs(
    {
      name: 'Nosy waddle',
      note: 'Rocks from side to side and keeps looking around, chirping.',
      reach: 0.16,
      planted: 0.5,
      lift: 0.13,
    },
    (m) => ({
      y: 0.012 - 0.022 * wave(2 * m),
      pitch: 0.1,
      roll: 0.2 * wave(m),
      yaw: 0.12 * sin(2 * PI * m),
      neckYaw: 0.4 * glance(m / 5),
      headYaw: 0.45 * glance(m / 5 - 0.02),
      headRoll: -0.2 * wave(m) + 0.25 * glance(m / 10),
      head: -0.05,
      jaw: 0.45 * burst(m / 5, 12) * (0.5 + 0.5 * wave(3 * m)),
      arms: [0.15 * wave(m), -0.15 * wave(m)],
      tail: (i) => [0.34 * sin(2 * PI * (m - i * 0.14)), 0.1],
    }),
  ),
];

export const raptorWalks: readonly Walk[] = [
  twoLegs(
    {
      name: 'Hunting sprint',
      note: 'Low and stretched out. The head stays locked on its prey and the tail balances.',
      reach: 0.27,
      planted: 0.34,
      lift: 0.17,
    },
    (m) => ({
      y: -0.015 - 0.028 * wave(2 * m),
      pitch: -0.14 + 0.03 * sin(4 * PI * m),
      roll: 0.05 * wave(m),
      yaw: 0.07 * sin(2 * PI * m),
      neck: -0.3 + 0.03 * wave(2 * m),
      neckYaw: -0.06 * sin(2 * PI * m),
      head: 0.42 - 0.03 * wave(2 * m),
      jaw: 0.03 + 0.35 * burst(m / 4),
      arms: [-0.5 + 0.15 * wave(m), -0.5 - 0.15 * wave(m)],
      tail: (i) => [0.1 * sin(2 * PI * (m - i * 0.1)), 0.09 + 0.03 * wave(2 * m - i * 0.1)],
    }),
  ),
  twoLegs(
    {
      name: 'Leaping gallop',
      note: 'Long uneven bounds: it rocks up and down and snaps its jaws at the top.',
      reach: 0.28,
      planted: 0.3,
      lift: 0.2,
      lands: [0, 0.24],
    },
    (m) => {
      const n = m - 0.12;
      const air = 0.5 - 0.5 * wave(n);
      return {
        y: 0.17 * air - 0.075,
        pitch: -0.05 + 0.17 * sin(2 * PI * n),
        roll: 0.06 * wave(n),
        neck: -0.2 - 0.2 * sin(2 * PI * n),
        head: 0.25 + 0.05 * wave(n),
        jaw: 0.65 * burst(n - 0.45, 3),
        arms: [-0.7 * air, -0.5 * air],
        tail: (i) => [0.06 * sin(2 * PI * n), 0.22 * wave(n - 0.1 - i * 0.1)],
      };
    },
  ),
  twoLegs(
    {
      name: 'Swagger',
      note: 'Upright and proud: big bobs of the head, high knees and a tail that snakes.',
      reach: 0.23,
      planted: 0.42,
      lift: 0.24,
    },
    (m) => ({
      y: 0.012 - 0.03 * wave(2 * m),
      pitch: 0.12,
      roll: 0.11 * wave(m),
      yaw: 0.14 * sin(2 * PI * m),
      neck: 0.05 - 0.26 * wave(2 * m + 0.15),
      neckYaw: -0.12 * sin(2 * PI * m),
      head: -0.12 + 0.24 * wave(2 * m + 0.15),
      headRoll: 0.14 * wave(m / 2),
      jaw: 0.4 * burst(m / 4, 6),
      arms: [0.5 * wave(m), -0.5 * wave(m)],
      tail: (i) => [0.3 * sin(2 * PI * (m - i * 0.17)), 0.05 + 0.05 * wave(2 * m)],
    }),
  ),
];

export const triceratopsWalks: readonly Walk[] = [
  {
    name: 'Heavy plod',
    note: 'One foot after another, with rolling shoulders and a head that sways low.',
    reach: 0.13,
    planted: 0.64,
    lift: 0.09,
    // Hind left, front left, hind right, front right.
    lands: [0, 0.25, 0.5, 0.75],
    pose: (c) => ({
      y: -0.016 * wave(2 * c - 0.3),
      roll: 0.075 * wave(c - 0.3),
      yaw: 0.05 * sin(2 * PI * c),
      pitch: 0.02 * wave(2 * c),
      neck: -0.05 + 0.05 * wave(2 * c - 0.1),
      neckYaw: 0.13 * sin(2 * PI * (c - 0.2)),
      headRoll: -0.06 * wave(c - 0.3),
      jaw: 0.22 * burst(c / 2, 4),
      tail: (i) => [0.24 * sin(2 * PI * (c - i * 0.13)), 0.03 * wave(2 * c)],
    }),
  },
  {
    name: 'Charging trot',
    note: 'Head down and horns first, bouncing from one pair of feet to the other.',
    reach: 0.16,
    planted: 0.42,
    lift: 0.13,
    lands: [0, 0.5, 0.5, 0],
    pose: (c) => {
      const m = c - 0.21;
      return {
        y: 0.035 - 0.045 * wave(2 * m),
        pitch: -0.07 + 0.04 * sin(4 * PI * m),
        roll: 0.04 * wave(m),
        neck: -0.24 + 0.09 * wave(2 * m - 0.15),
        jaw: 0.1,
        headRoll: 0.07 * sin(2 * PI * m),
        tail: (i) => [0.1 * sin(2 * PI * m), 0.3 + 0.14 * wave(2 * m - 0.2 - i * 0.1)],
      };
    },
  },
  {
    name: 'Angry stomp',
    note: 'Lifts its feet high and slams them down, tossing its horns every other step.',
    reach: 0.13,
    planted: 0.56,
    lift: 0.19,
    lands: [0, 0.2, 0.5, 0.7],
    pose: (c) => {
      const toss = burst(c / 2 - 0.3, 3);
      const thud = abs(sin(2 * PI * (c - 0.02))) ** 0.6;
      return {
        y: 0.045 * thud - 0.035,
        roll: 0.13 * sin(2 * PI * (c - 0.05)),
        pitch: 0.05 * sin(4 * PI * c),
        neck: -0.12 + 0.42 * toss,
        neckYaw: 0.16 * sin(PI * c),
        headRoll: 0.16 * sin(2 * PI * c) * (1 - toss),
        jaw: 0.55 * toss,
        tail: (i) => [0.32 * sin(2 * PI * (c - i * 0.15)), 0.12],
      };
    },
  },
];
