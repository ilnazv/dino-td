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
  readonly headYaw?: number;
  readonly headRoll?: number;
  /** How far the mouth is open. */
  readonly jaw?: number;
  /** How far each arm swings back. */
  readonly arms?: readonly [number, number];
  /** How far the wings are raised at the shoulder, and from there at the wrist. */
  readonly wings?: readonly [number, number];
  /** How far it holds both arms away from its body. */
  readonly spread?: number;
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

const { PI, cos, max, sin, tanh } = Math;

/** Is 1 whenever `cycles` is whole, and -1 halfway between. */
const wave = (cycles: number) => cos(2 * PI * cycles);
/** The same a quarter of a cycle later. */
const late = (cycles: number) => sin(2 * PI * cycles);
/** Goes to one side, stays a moment and jerks to the other, as birds look around. */
const glance = (cycles: number) => tanh(5 * late(cycles));
/** Short bursts: 1 whenever `cycles` is whole, and mostly 0 in between. */
const burst = (cycles: number, sharp = 8) => max(0, wave(cycles)) ** sharp;

/** `middle` is whole when the first foot is right under the body, and half when the second is. */
function twoLegs(
  walk: Pick<Walk, 'reach' | 'planted' | 'lift'> & Partial<Pick<Walk, 'lands'>>,
  pose: (middle: number) => Pose,
): Walk {
  return { lands: [0, 0.5], ...walk, pose: (cycles) => pose(cycles - walk.planted / 2) };
}

/**
 * Light little steps with a level body. Compies come in swarms and take several steps a second, so the head
 * stays almost still and only looks around slowly, over many steps.
 */
export const scurry = twoLegs({ reach: 0.2, planted: 0.42, lift: 0.1 }, (m) => ({
  y: -0.01 * wave(2 * m) - 0.02,
  pitch: -0.08,
  roll: 0.03 * wave(m),
  neck: -0.2 + 0.06 * late(m / 7),
  neckYaw: 0.14 * late(m / 9),
  head: 0.24 - 0.04 * late(m / 7),
  headYaw: 0.2 * late(m / 9 - 0.05),
  jaw: 0.3 * burst(m / 12, 30),
  arms: [0.1 * wave(m), -0.1 * wave(m)],
  tail: (i) => [0.13 * late(m - i * 0.12), 0.04 * late(m / 7 - i * 0.1)],
}));

/** Bounces along on both feet, flapping its arms, with its tail whipping up and down. */
export const hop = twoLegs(
  {
    reach: 0.17,
    planted: 0.36,
    lift: 0.2,
    lands: [0, 0.07],
  },
  (m) => {
    const air = 0.5 - 0.5 * wave(m);
    return {
      y: 0.24 * air ** 1.2 - 0.07,
      pitch: 0.14 * late(m) - 0.05,
      neck: -0.18 * wave(m - 0.1),
      head: 0.12 * wave(m - 0.1),
      jaw: 0.4 * burst(m / 2 - 0.25),
      arms: [-0.9 * air, -0.9 * air],
      tail: (i) => [0, 0.32 * wave(m - 0.12 - i * 0.12)],
    };
  },
);

/** Rocks from side to side and keeps looking around, chirping. */
export const nosyWaddle = twoLegs(
  {
    reach: 0.16,
    planted: 0.5,
    lift: 0.13,
  },
  (m) => ({
    y: 0.012 - 0.022 * wave(2 * m),
    pitch: 0.1,
    roll: 0.2 * wave(m),
    yaw: 0.12 * late(m),
    neckYaw: 0.4 * glance(m / 5),
    headYaw: 0.45 * glance(m / 5 - 0.02),
    headRoll: -0.2 * wave(m) + 0.25 * glance(m / 10),
    head: -0.05,
    jaw: 0.45 * burst(m / 5, 12) * (0.5 + 0.5 * wave(3 * m)),
    arms: [0.15 * wave(m), -0.15 * wave(m)],
    tail: (i) => [0.34 * late(m - i * 0.14), 0.1],
  }),
);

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

/** Long uneven bounds. It rocks up and down, and snaps its jaws at the top. */
export const leapingGallop = twoLegs(
  {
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
      pitch: -0.05 + 0.17 * late(n),
      roll: 0.06 * wave(n),
      neck: -0.2 - 0.2 * late(n),
      head: 0.25 + 0.05 * wave(n),
      jaw: 0.65 * burst(n - 0.45, 3),
      arms: [-0.7 * air, -0.5 * air],
      tail: (i) => [0.06 * late(n), 0.22 * wave(n - 0.1 - i * 0.1)],
    };
  },
);

/** Upright and proud, with big bobs of the head, high knees and a tail that snakes. */
export const swagger = twoLegs(
  {
    reach: 0.23,
    planted: 0.42,
    lift: 0.24,
  },
  (m) => ({
    y: 0.012 - 0.03 * wave(2 * m),
    pitch: 0.12,
    roll: 0.11 * wave(m),
    yaw: 0.14 * late(m),
    neck: 0.05 - 0.26 * wave(2 * m + 0.15),
    neckYaw: -0.12 * late(m),
    head: -0.12 + 0.24 * wave(2 * m + 0.15),
    headRoll: 0.14 * wave(m / 2),
    jaw: 0.4 * burst(m / 4, 6),
    arms: [0.5 * wave(m), -0.5 * wave(m)],
    tail: (i) => [0.3 * late(m - i * 0.17), 0.05 + 0.05 * wave(2 * m)],
  }),
);

/** Creeps along low and fast on the tips of its toes, and keeps looking back over its shoulder. */
export const sneak = twoLegs({ reach: 0.2, planted: 0.4, lift: 0.19 }, (m) => {
  const back = max(0, late(m / 6)) ** 2;
  return {
    y: -0.06 - 0.024 * wave(2 * m),
    pitch: -0.1,
    roll: 0.09 * wave(m),
    yaw: 0.1 * late(m),
    neck: -0.12 + 0.3 * back + 0.05 * wave(2 * m),
    neckYaw: 0.75 * back,
    head: 0.24 - 0.2 * back,
    headYaw: 0.7 * back,
    jaw: 0.08 + 0.3 * burst(m / 6 - 0.25, 10),
    arms: [-0.6 + 0.2 * late(2 * m), -0.6 - 0.2 * late(2 * m)],
    tail: (i) => [0.2 * late(m - i * 0.16), 0.16 + 0.04 * wave(2 * m)],
  };
});

/** Skips along as light as a feather, and lets its long tail float behind it in slow waves. */
export const skip = twoLegs({ reach: 0.2, planted: 0.3, lift: 0.16, lands: [0, 0.32] }, (m) => {
  const air = 0.5 - 0.5 * wave(m - 0.16);
  return {
    y: 0.2 * air - 0.05,
    pitch: 0.06 + 0.07 * late(m - 0.16),
    roll: 0.1 * wave(m / 2),
    yaw: 0.14 * late(m / 2),
    neck: -0.1 * wave(m - 0.2),
    head: 0.04,
    headYaw: 0.35 * glance(m / 6),
    headRoll: 0.18 * wave(m / 2),
    jaw: 0.3 * burst(m / 4, 8),
    arms: [-0.5 - 0.7 * air, -0.5 - 0.7 * air],
    tail: (i) => [0.3 * late(m / 2 - i * 0.16), -0.04 + 0.16 * wave(m - 0.3 - i * 0.17)],
  };
});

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

/** Heavy steps under a shield that it holds up and hardly moves, turning it now and then to look around. */
export const shieldWall: Walk = {
  reach: 0.13,
  planted: 0.62,
  lift: 0.1,
  lands: [0, 0.25, 0.5, 0.75],
  pose: (c) => ({
    y: -0.022 * wave(2 * c - 0.3),
    roll: 0.05 * wave(c - 0.3),
    yaw: 0.04 * late(c),
    pitch: 0.03 + 0.02 * wave(2 * c),
    neck: 0.06 - 0.02 * wave(2 * c - 0.1),
    neckYaw: 0.22 * glance(c / 6),
    headRoll: 0.03 * wave(c - 0.3),
    jaw: 0.3 * burst(c / 6 - 0.2, 10),
    tail: (i) => [0.16 * late(c - i * 0.13), 0.05],
  }),
};

/** Head down and horns first, bouncing from one pair of feet to the other. */
export const chargingTrot: Walk = {
  reach: 0.16,
  planted: 0.42,
  lift: 0.13,
  lands: [0, 0.5, 0.5, 0],
  pose: (c) => {
    const m = c - 0.21;
    return {
      y: -0.01 - 0.035 * wave(2 * m),
      pitch: -0.07 + 0.04 * late(2 * m),
      roll: 0.04 * wave(m),
      neck: -0.24 + 0.09 * wave(2 * m - 0.15),
      jaw: 0.1,
      headRoll: 0.07 * late(m),
      tail: (i) => [0.1 * late(m), 0.3 + 0.14 * wave(2 * m - 0.2 - i * 0.1)],
    };
  },
};

/** Lifts its feet high and slams them down, tossing its horns every other step. */
export const angryStomp: Walk = {
  reach: 0.13,
  planted: 0.56,
  lift: 0.19,
  lands: [0, 0.2, 0.5, 0.7],
  pose: (c) => {
    const toss = burst(c / 2 - 0.3, 3);
    const thud = Math.abs(late(c - 0.02)) ** 0.6;
    return {
      y: 0.045 * thud - 0.035,
      roll: 0.13 * late(c - 0.05),
      pitch: 0.05 * late(2 * c),
      neck: -0.12 + 0.42 * toss,
      neckYaw: 0.16 * late(c / 2),
      headRoll: 0.16 * late(c) * (1 - toss),
      jaw: 0.55 * toss,
      tail: (i) => [0.32 * late(c - i * 0.15), 0.12],
    };
  },
};

/** Marches with its bald head held out in front, nodding at every step as if to knock on a door. */
export const ramMarch = twoLegs({ reach: 0.2, planted: 0.46, lift: 0.13 }, (m) => ({
  y: -0.02 - 0.022 * wave(2 * m),
  pitch: -0.1 + 0.03 * late(2 * m),
  roll: 0.08 * wave(m),
  yaw: 0.06 * late(m),
  neck: -0.24 + 0.1 * wave(2 * m - 0.1),
  head: 0.06 - 0.16 * wave(2 * m - 0.2),
  jaw: 0.25 * burst(m / 4 - 0.5),
  arms: [-0.3 + 0.35 * wave(m), -0.3 - 0.35 * wave(m)],
  tail: (i) => [0.14 * late(m - i * 0.12), 0.1 + 0.05 * wave(2 * m - i * 0.1)],
}));

/** Struts with a rolling chest, and throws its head at whoever looks at it. */
export const pickAFight = twoLegs({ reach: 0.19, planted: 0.5, lift: 0.19 }, (m) => {
  const butt = burst(m / 3 - 0.2, 10);
  return {
    x: 0.05 * butt,
    y: -0.01 - 0.026 * wave(2 * m),
    pitch: 0.1 - 0.2 * butt,
    roll: 0.16 * wave(m),
    yaw: 0.16 * late(m),
    neck: 0.02 - 0.45 * butt,
    neckYaw: 0.25 * glance(m / 6) * (1 - butt),
    head: -0.08 - 0.45 * butt,
    headRoll: 0.12 * wave(m),
    jaw: 0.35 * burst(m / 3 - 0.5, 6),
    arms: [0.5 * wave(m) - 0.3, -0.5 * wave(m) - 0.3],
    tail: (i) => [0.22 * late(m - i * 0.15), 0.08],
  };
});

/** Head down and tail out: nothing will stop it now. */
export const headlong = twoLegs({ reach: 0.27, planted: 0.32, lift: 0.18 }, (m) => ({
  y: -0.05 - 0.03 * wave(2 * m),
  pitch: -0.24 + 0.04 * late(2 * m),
  roll: 0.05 * wave(m),
  neck: -0.42 + 0.05 * wave(2 * m),
  head: -0.38 + 0.05 * late(2 * m),
  arms: [-1 + 0.2 * wave(m), -1 - 0.2 * wave(m)],
  tail: (i) => [0.06 * late(m - i * 0.1), 0.16 + 0.05 * wave(2 * m - i * 0.1)],
}));

/** Long calm steps, with a head that glides along and a heavy tail that swings behind. */
export const stately = twoLegs({ reach: 0.25, planted: 0.52, lift: 0.13 }, (m) => ({
  y: -0.02 - 0.02 * wave(2 * m),
  pitch: 0.02 * late(2 * m),
  roll: 0.06 * wave(m),
  yaw: 0.06 * late(m),
  neck: -0.04 + 0.1 * wave(2 * m + 0.1),
  neckYaw: 0.14 * late(m / 5) - 0.05 * late(m),
  head: 0.02 - 0.09 * wave(2 * m + 0.1),
  headYaw: 0.16 * late(m / 5 - 0.04),
  jaw: 0.25 * burst(m / 5 - 0.5, 12),
  arms: [0.35 * wave(m), -0.35 * wave(m)],
  tail: (i) => [0.17 * late(m - i * 0.13), 0.04 * wave(2 * m - i * 0.1)],
}));

/** Slow heavy steps, upright, with its scythes held ready. Every few steps one arm sweeps, as if it mowed grass. */
export const reaping = twoLegs({ reach: 0.22, planted: 0.6, lift: 0.15 }, (m) => {
  const [left, right] = [burst(m / 4, 6), burst(m / 4 - 0.5, 6)];
  return {
    y: -0.02 - 0.028 * wave(2 * m),
    pitch: 0.05 + 0.02 * late(2 * m),
    roll: 0.08 * wave(m),
    yaw: 0.05 * late(m) + 0.12 * (right - left),
    neck: -0.03 + 0.08 * wave(2 * m + 0.1),
    neckYaw: 0.16 * glance(m / 6),
    head: 0.04 - 0.07 * wave(2 * m + 0.1),
    headYaw: 0.14 * glance(m / 6 - 0.03),
    jaw: 0.4 * burst(m / 4 - 0.25, 10),
    arms: [-0.12 + 0.12 * wave(m) - 0.75 * left, -0.12 - 0.12 * wave(m) - 0.75 * right],
    tail: (i) => [0.14 * late(m - i * 0.13), 0.03 * wave(2 * m - i * 0.1)],
  };
});

/** Prances like a horse in a parade: high knees, a high head and a proud bounce. */
export const parade = twoLegs({ reach: 0.21, planted: 0.42, lift: 0.27 }, (m) => ({
  y: 0.01 - 0.035 * wave(2 * m),
  pitch: 0.1 + 0.04 * late(2 * m),
  roll: 0.07 * wave(m),
  neck: 0.1 - 0.1 * wave(2 * m - 0.1),
  head: -0.14 + 0.14 * wave(2 * m - 0.15),
  headRoll: 0.1 * late(m),
  jaw: 0.35 * burst(m / 2 - 0.5, 6),
  arms: [-0.7 + 0.4 * wave(m), -0.7 - 0.4 * wave(m)],
  tail: (i) => [0.14 * late(m - i * 0.14), 0.12 + 0.09 * wave(2 * m - 0.1 - i * 0.12)],
}));

/** Trots low over the ground with its snout down, sniffing for soft earth, and holds its big claws ready. */
export const sniffingTrot = twoLegs({ reach: 0.19, planted: 0.44, lift: 0.11 }, (m) => ({
  y: -0.035 - 0.014 * wave(2 * m),
  pitch: -0.2,
  roll: 0.05 * wave(m),
  neck: -0.3 + 0.12 * late(m / 5),
  neckYaw: 0.22 * glance(m / 6),
  head: 0.12 + 0.1 * wave(2 * m),
  headYaw: 0.15 * glance(m / 6 - 0.03),
  arms: [0.35 + 0.2 * wave(m), 0.35 - 0.2 * wave(m)],
  tail: (i) => [0.12 * late(m - i * 0.12), 0.14],
}));

/**
 * Beats its wings a few times and then glides for a moment. It has no legs that walk, so `reach` and `planted` only say how
 * far it gets with each beat.
 */
export const flap: Walk = {
  reach: 0.26,
  planted: 0.5,
  lift: 0,
  lands: [],
  pose: (m) => {
    const beats = 0.6 + 0.4 * tanh(4 * (wave(m / 5) + 0.45));
    return {
      y: -0.07 * late(m) * beats,
      pitch: 0.06 + 0.04 * wave(m) * beats,
      roll: 0.05 * late(m / 5),
      neck: -0.08 + 0.05 * late(m / 3),
      head: -0.06 - 0.04 * wave(m) * beats,
      headYaw: 0.25 * glance(m / 9),
      jaw: 0.4 * burst(m / 9, 20),
      wings: [0.18 + 0.5 * late(m) * beats, -0.14 + 0.42 * late(m - 0.16) * beats],
      tail: () => [0, 0.1 * wave(m)],
    };
  },
};

/** Digs with both arms, one after the other, behind its stretched out snout. */
export const digging = twoLegs({ reach: 0.2, planted: 0.5, lift: 0.08 }, (m) => ({
  pitch: -0.12,
  roll: 0.1 * wave(m),
  neck: -0.45,
  head: 0.25,
  arms: [1.1 * wave(m), -1.1 * wave(m)],
  tail: (i) => [0.2 * late(m - i * 0.15), 0.2],
}));

/** Sits back with its head askew and does not know where it is. */
export const dazed = twoLegs({ reach: 0.03, planted: 0.9, lift: 0 }, () => ({
  y: -0.07,
  pitch: 0.34,
  neck: 0.25,
  neckYaw: 0.35,
  head: -0.15,
  headRoll: 0.55,
  jaw: 0.35,
  arms: [-0.9, -0.5],
  tail: () => [0.12, -0.2],
}));

/** Stands with its feet together, its head up and its mouth wide open. */
export const honking = twoLegs({ reach: 0.03, planted: 0.9, lift: 0 }, () => ({
  pitch: 0.2,
  neck: 0.3,
  head: 0.3,
  jaw: 0.75,
  arms: [-0.5, -0.5],
  tail: () => [0, -0.1],
}));

/** Leans back with its neck drawn in, to throw its head forward the moment it goes on. */
export const aiming = twoLegs({ reach: 0.05, planted: 0.9, lift: 0 }, () => ({
  pitch: 0.28,
  neck: 0.62,
  head: -0.75,
  jaw: 0.12,
  arms: [-0.7, -0.7],
  tail: () => [0, -0.16],
}));

/** Sneaks along bent low, with its nose near the ground, and swings its head from side to side to sniff for food. */
export const prowl = twoLegs({ reach: 0.23, planted: 0.5, lift: 0.17 }, (m) => ({
  y: -0.05 - 0.02 * wave(2 * m),
  pitch: -0.2 + 0.03 * late(2 * m),
  roll: 0.06 * wave(m),
  neck: -0.42 + 0.08 * late(m / 3),
  neckYaw: 0.3 * late(m / 4),
  head: 0.36 - 0.06 * wave(2 * m),
  headYaw: 0.25 * late(m / 4 - 0.06),
  jaw: 0.05 + 0.3 * burst(m / 4 - 0.25, 12),
  arms: [-0.3 + 0.12 * wave(m), -0.3 - 0.12 * wave(m)],
  tail: (i) => [0.16 * late(m - i * 0.12), 0.16 + 0.03 * wave(2 * m - i * 0.1)],
}));

/** Stands with its mouth in its food and its tail up. */
export const pecking = twoLegs({ reach: 0.08, planted: 0.9, lift: 0 }, () => ({
  y: -0.09,
  pitch: -0.42,
  neck: -0.72,
  head: 0.1,
  jaw: 0.4,
  arms: [-0.8, -0.8],
  tail: () => [0, 0.14],
}));

/** Rears up with its chest out and its beak to the sky, to blow the moment it goes on. */
export const breathingIn = twoLegs({ reach: 0.05, planted: 0.9, lift: 0 }, () => ({
  y: 0.03,
  pitch: 0.34,
  neck: 0.35,
  head: 0.1,
  jaw: 0.6,
  arms: [-1, -1],
  tail: () => [0, -0.2],
}));

/** Draws in its neck and its breath, with its chest up and its mouth nearly closed. */
export const drawingBreath = twoLegs({ reach: 0.06, planted: 0.9, lift: 0 }, () => ({
  x: -0.05,
  y: -0.03,
  pitch: 0.3,
  neck: 0.35,
  head: -0.6,
  jaw: 0.1,
  arms: [-0.9, -0.9],
  tail: (i) => [0, -0.16 + 0.04 * i],
}));

/** Throws its head forward with its jaws as wide as they go, and its tail straight out behind. */
export const bellowing = twoLegs({ reach: 0.06, planted: 0.9, lift: 0 }, () => ({
  x: 0.08,
  y: -0.06,
  pitch: -0.12,
  neck: -0.05,
  head: 0.42,
  jaw: 0.95,
  arms: [0.6, 0.6],
  tail: () => [0, 0.16],
}));

/** Lunges down with its jaws wide open and its tail up. */
export const snapping = twoLegs({ reach: 0.1, planted: 0.9, lift: 0 }, () => ({
  y: -0.14,
  pitch: -0.5,
  neck: -0.6,
  head: 0.28,
  jaw: 0.85,
  arms: [0.5, 0.5],
  tail: () => [0, 0.2],
}));

/** Throws its head back, with its mouth half open, to let what is in it slide down. */
export const gulping = twoLegs({ reach: 0.1, planted: 0.9, lift: 0 }, () => ({
  y: -0.03,
  pitch: 0.24,
  neck: 0.4,
  head: 0.45,
  jaw: 0.38,
  arms: [-0.5, -0.5],
  tail: () => [0, -0.12],
}));

/** Takes long, heavy steps. The head pushes forward and stays there, like that of a big ground bird on the hunt. */
export const stalk = twoLegs({ reach: 0.27, planted: 0.62, lift: 0.17 }, (m) => ({
  y: -0.02 - 0.026 * wave(2 * m),
  pitch: 0.03,
  roll: 0.05 * wave(m),
  neck: -0.16 + 0.13 * late(2 * m),
  head: 0.12 - 0.13 * late(2 * m),
  headYaw: 0.1 * late(m / 3),
  jaw: 0.06,
  arms: [0.18 + 0.1 * wave(m), 0.18 - 0.1 * wave(m)],
  tail: (i) => [0.08 * late(m - i * 0.12), 0.12],
}));

/** Puts one heavy foot before the other as if everything belonged to him. The head stays high and sways over his prey. */
export const tyrantTread = twoLegs({ reach: 0.25, planted: 0.64, lift: 0.19 }, (m) => ({
  y: -0.015 - 0.03 * wave(2 * m),
  pitch: 0.06 + 0.02 * late(2 * m),
  roll: 0.075 * wave(m),
  yaw: 0.06 * late(m),
  neck: -0.02 + 0.07 * late(2 * m),
  neckYaw: 0.12 * late(m / 2) - 0.05 * late(m),
  head: -0.04 - 0.08 * late(2 * m),
  headYaw: 0.1 * late(m / 2 - 0.05),
  headRoll: -0.05 * wave(m),
  jaw: 0.1 + 0.42 * burst(m / 4, 10),
  arms: [0.15 * wave(m), -0.15 * wave(m)],
  tail: (i) => [0.13 * late(m - i * 0.13), 0.08 + 0.03 * wave(2 * m - i * 0.1)],
}));

/** Swims with its neck stretched out and its arms against its body, and its tail does the work. */
export const swim = twoLegs({ reach: 0.3, planted: 0.5, lift: 0.1 }, (m) => ({
  y: -0.05,
  roll: 0.06 * wave(m),
  yaw: 0.05 * wave(m),
  neck: -1,
  head: 0.75,
  arms: [-0.9, -0.9],
  tail: (i) => [(0.16 + 0.1 * i) * late(m - i * 0.2), 0],
}));

/** Paddles along like a duck, with its head high and its tail wagging. */
export const paddle = twoLegs({ reach: 0.14, planted: 0.5, lift: 0.1 }, (m) => ({
  y: 0.012 * wave(m / 2),
  pitch: 0.1,
  roll: 0.07 * wave(m / 2),
  neck: 0.06 + 0.1 * wave(m),
  head: -0.06 - 0.1 * wave(m),
  headYaw: 0.35 * glance(m / 7),
  jaw: 0.4 * burst(m / 7, 12),
  arms: [0.2, 0.2],
  tail: (i) => [0.3 * late(m - i * 0.1), 0.18],
}));

/** Plants its feet, throws its head up and screams with its beak wide open, its wings spread and its tail raised. */
export const screaming = twoLegs({ reach: 0.03, planted: 0.9, lift: 0 }, () => ({
  pitch: 0.22,
  neck: 0.35,
  head: 0.25,
  jaw: 0.8,
  arms: [-1.1, -1.1],
  tail: () => [0, 0.3],
}));

/** Stands low and wide, with its long mouth open towards the sky. */
export const roaring = twoLegs({ reach: 0.06, planted: 0.9, lift: 0 }, () => ({
  y: -0.05,
  pitch: 0.16,
  neck: 0.2,
  head: 0.5,
  jaw: 0.85,
  arms: [-0.8, -0.8],
  tail: () => [0, 0.14],
}));

/** Rears up, spreads its long arms wide and high, and screams at the sky. */
export const summoning = twoLegs({ reach: 0.05, planted: 0.9, lift: 0 }, () => ({
  y: 0.02,
  pitch: 0.26,
  neck: 0.12,
  head: 0.3,
  jaw: 0.8,
  arms: [-0.45, -0.45],
  spread: 1.95,
  tail: () => [0, 0.05],
}));

/** Bows down over its long claws, which are in the ground in front of it. */
export const raking = twoLegs({ reach: 0.12, planted: 0.9, lift: 0 }, () => ({
  x: 0.08,
  y: -0.16,
  pitch: -0.5,
  neck: 0.12,
  head: 0.2,
  jaw: 0.6,
  arms: [0.35, 0.35],
  spread: 0.15,
  tail: () => [0, 0.3],
}));

/** Crouches with its tail up and its beak open, to lay eggs. */
export const laying = twoLegs({ reach: 0.03, planted: 0.9, lift: 0 }, () => ({
  y: -0.15,
  pitch: 0.2,
  neck: -0.35,
  head: -0.12,
  jaw: 0.35,
  arms: [0.3, 0.3],
  tail: () => [0, 0.4],
}));

/** Ambles with its nose near the ground, swinging the spikes on its tail from side to side. */
export const lowAmble: Walk = {
  reach: 0.13,
  planted: 0.64,
  lift: 0.09,
  lands: [0, 0.25, 0.5, 0.75],
  pose: (c) => ({
    y: -0.016 * wave(2 * c - 0.3),
    roll: 0.085 * wave(c - 0.3),
    yaw: 0.05 * late(c),
    pitch: 0.018 * wave(2 * c),
    neck: -0.02 + 0.07 * late(c / 3),
    neckYaw: 0.22 * late(c / 2 - 0.1),
    head: 0.04 * wave(2 * c),
    headYaw: 0.12 * late(c / 2 - 0.15),
    jaw: 0.25 * burst(c / 3 - 0.5, 6) * (0.6 + 0.4 * wave(4 * c)),
    tail: (i) => [0.36 * late(c - i * 0.16), 0.08 + 0.03 * wave(2 * c)],
  }),
};

/** Sets down one huge foot after the other, and sways so little that it seems to weigh as much as a hill. */
export const ponderous: Walk = {
  reach: 0.24,
  planted: 0.64,
  lift: 0.13,
  lands: [0, 0.25, 0.5, 0.75],
  pose: (c) => ({
    y: 0.012 * wave(2 * c),
    roll: 0.025 * late(c),
    neck: 0.05 * late(c),
    neckYaw: 0.1 * late(c / 4),
    head: -0.06 * late(c),
    tail: (i) => [0.16 * late(c / 2 - i * 0.12), 0.03],
  }),
};

/** Leans back and raises its head, before its foot comes down. */
export const rearing: Walk = {
  ...ponderous,
  pose: () => ({
    x: -0.03,
    y: 0.01,
    pitch: 0.06,
    neck: 0.16,
    head: -0.1,
    jaw: 0.3,
    tail: (i) => [0, i === 0 ? -0.06 : 0.05],
  }),
};

/** Stamps along with its tail raised, and whips it around every other step. */
export const tailWhip: Walk = {
  reach: 0.13,
  planted: 0.56,
  lift: 0.15,
  lands: [0, 0.2, 0.5, 0.7],
  pose: (c) => {
    const whip = tanh(3 * late(c / 2));
    return {
      y: 0.035 * Math.abs(late(c - 0.02)) ** 0.6 - 0.035,
      roll: 0.1 * late(c - 0.05),
      yaw: -0.09 * whip,
      pitch: -0.02 + 0.03 * late(2 * c),
      neck: 0.06 + 0.06 * wave(2 * c),
      neckYaw: 0.24 * whip,
      jaw: 0.4 * burst(c / 2 - 0.6, 4),
      tail: (i) => [0.42 * tanh(3 * late(c / 2 - i * 0.05)), 0.2 + 0.05 * wave(2 * c)],
    };
  },
};

/** Stands low with its feet apart and its tail out straight, to swing the club at the end of it. */
export const clubbing: Walk = {
  reach: 0.13,
  planted: 0.64,
  lift: 0.06,
  lands: [0, 0.25, 0.5, 0.75],
  pose: () => ({
    y: -0.03,
    pitch: -0.05,
    neck: -0.12,
    head: 0.1,
    jaw: 0.35,
    tail: (i) => [0, i === 0 ? 0.16 : 0.02],
  }),
};

/** Goes from one walk to another, where `share` is how much there is of the second. Feet land in turn as in the first. */
export function between(from: Walk, to: Walk, share: number): Walk {
  if (share <= 0) return from;
  if (share >= 1) return to;
  const mix = (a = 0, b = 0) => a + (b - a) * share;
  return {
    reach: mix(from.reach, to.reach),
    planted: mix(from.planted, to.planted),
    lift: mix(from.lift, to.lift),
    lands: from.lands,
    pose: (cycles) => {
      const [a, b] = [from.pose(cycles), to.pose(cycles)];
      return {
        x: mix(a.x, b.x),
        y: mix(a.y, b.y),
        roll: mix(a.roll, b.roll),
        pitch: mix(a.pitch, b.pitch),
        yaw: mix(a.yaw, b.yaw),
        neck: mix(a.neck, b.neck),
        neckYaw: mix(a.neckYaw, b.neckYaw),
        head: mix(a.head, b.head),
        headYaw: mix(a.headYaw, b.headYaw),
        headRoll: mix(a.headRoll, b.headRoll),
        jaw: mix(a.jaw, b.jaw),
        arms: [mix(a.arms?.[0], b.arms?.[0]), mix(a.arms?.[1], b.arms?.[1])],
        spread: mix(a.spread, b.spread),
        tail: (part) => {
          const [one, other] = [a.tail?.(part), b.tail?.(part)];
          return [mix(one?.[0], other?.[0]), mix(one?.[1], other?.[1])];
        },
      };
    },
  };
}
